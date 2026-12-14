package tests

import (
	"context"
	"errors"
	"fmt"
	"math"
	"path/filepath"
	"sync"
	"testing"
	"time"

	"garages-zone5-backend/internal/config"
	"garages-zone5-backend/internal/database"
	"garages-zone5-backend/internal/modules/finance"
	appErrors "garages-zone5-backend/internal/platform/errors"
	"garages-zone5-backend/internal/platform/mailer"

	"gorm.io/gorm"
)

// newFinanceTestService uses a real on-disk database so concurrency behaves like production.
func newFinanceTestService(t *testing.T) (finance.Service, *gorm.DB) {
	t.Helper()
	cfg := &config.Config{
		Env:      "test",
		DBDriver: "sqlite",
		DBName:   filepath.Join(t.TempDir(), "finance.db"),
	}
	db, err := database.Connect(cfg)
	if err != nil {
		t.Fatalf("connect: %v", err)
	}
	sqlDB, _ := db.DB()
	t.Cleanup(func() { sqlDB.Close() })
	// Connect seeds demo records on an empty database; start each test from a clean ledger.
	if err := db.Exec("DELETE FROM payments").Error; err != nil {
		t.Fatal(err)
	}
	if err := db.Exec("DELETE FROM bills").Error; err != nil {
		t.Fatal(err)
	}
	svc := finance.NewService(finance.NewRepository(db), nil, mailer.NewResendMailer("", "", ""))
	return svc, db
}

func futureDue() string { return time.Now().AddDate(0, 0, 14).Format("2006-01-02") }
func pastDue() string   { return time.Now().AddDate(0, 0, -7).Format("2006-01-02") }
func sumFloat(xs ...float64) float64 {
	var s float64
	for _, x := range xs {
		s += x
	}
	return math.Round(s*100) / 100
}

func mustBill(t *testing.T, svc finance.Service, amount float64, due string) *finance.BillDTO {
	t.Helper()
	b, err := svc.CreateBill(context.Background(), finance.CreateBillDTO{
		MemberID: "MEM-1", MemberName: "Test Member", Description: "Dues", Amount: amount, Due: due,
	})
	if err != nil {
		t.Fatalf("create bill: %v", err)
	}
	return b
}

func mustPay(t *testing.T, svc finance.Service, billID string, amount float64) {
	t.Helper()
	if _, err := svc.RecordPayment(context.Background(), finance.RecordPaymentDTO{BillID: billID, Amount: amount, Method: "Cash"}); err != nil {
		t.Fatalf("pay %v on %s: %v", amount, billID, err)
	}
}

func getBill(t *testing.T, svc finance.Service, id string) *finance.BillDTO {
	t.Helper()
	b, err := svc.GetBillByID(context.Background(), id)
	if err != nil {
		t.Fatalf("get bill: %v", err)
	}
	return b
}

func TestPaymentLifecycle(t *testing.T) {
	svc, _ := newFinanceTestService(t)
	b := mustBill(t, svc, 150, futureDue())

	if b.Status != "Pending" || b.Paid != 0 {
		t.Fatalf("new bill: status=%s paid=%v", b.Status, b.Paid)
	}

	mustPay(t, svc, b.ID, 50)
	if got := getBill(t, svc, b.ID); got.Status != "Partially paid" || got.Paid != 50 {
		t.Fatalf("after 50: status=%s paid=%v", got.Status, got.Paid)
	}

	mustPay(t, svc, b.ID, 100)
	if got := getBill(t, svc, b.ID); got.Status != "Paid" || got.Paid != 150 {
		t.Fatalf("after full payment: status=%s paid=%v", got.Status, got.Paid)
	}

	if _, err := svc.RecordPayment(context.Background(), finance.RecordPaymentDTO{BillID: b.ID, Amount: 0.01, Method: "Cash"}); err == nil {
		t.Fatal("overpayment on a settled bill was accepted")
	}
}

func TestOverpaymentRejectedWithRemainingBalance(t *testing.T) {
	svc, _ := newFinanceTestService(t)
	b := mustBill(t, svc, 100, futureDue())
	mustPay(t, svc, b.ID, 60)

	_, err := svc.RecordPayment(context.Background(), finance.RecordPaymentDTO{BillID: b.ID, Amount: 50, Method: "Cash"})
	var appErr *appErrors.AppError
	if !errors.As(err, &appErr) || appErr.StatusCode != 400 {
		t.Fatalf("expected 400 AppError, got %v", err)
	}
	if got := getBill(t, svc, b.ID); got.Paid != 60 {
		t.Fatalf("rejected payment changed the bill: paid=%v", got.Paid)
	}
}

func TestOverdueAppliesWithoutAnyPayment(t *testing.T) {
	svc, _ := newFinanceTestService(t)
	past := mustBill(t, svc, 150, pastDue())
	if past.Status != "Overdue" {
		t.Fatalf("past-due unpaid bill created as %s, want Overdue", past.Status)
	}

	partialPast := mustBill(t, svc, 200, pastDue())
	mustPay(t, svc, partialPast.ID, 20)
	if got := getBill(t, svc, partialPast.ID); got.Status != "Overdue" {
		t.Fatalf("partly paid, past-due bill is %s, want Overdue", got.Status)
	}
}

func TestConcurrentPaymentsNeverOverpay(t *testing.T) {
	svc, _ := newFinanceTestService(t)
	b := mustBill(t, svc, 100, futureDue())

	const workers = 25
	var wg sync.WaitGroup
	var mu sync.Mutex
	var accepted float64
	var unexpected []error

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, err := svc.RecordPayment(context.Background(), finance.RecordPaymentDTO{BillID: b.ID, Amount: 10, Method: "Cash"})
			mu.Lock()
			defer mu.Unlock()
			if err == nil {
				accepted += 10
				return
			}
			var appErr *appErrors.AppError
			if !errors.As(err, &appErr) {
				unexpected = append(unexpected, err) // business rejections are expected; infrastructure errors are not
			}
		}()
	}
	wg.Wait()

	if len(unexpected) > 0 {
		t.Fatalf("unexpected infrastructure errors: %v", unexpected[0])
	}
	got := getBill(t, svc, b.ID)
	if got.Paid > 100 {
		t.Fatalf("bill overpaid: paid=%v", got.Paid)
	}
	if got.Paid != accepted {
		t.Fatalf("bill paid=%v but accepted payments total %v", got.Paid, accepted)
	}
	if got.Paid != 100 || got.Status != "Paid" {
		t.Fatalf("expected all 10 payments of 10 to land: paid=%v status=%s", got.Paid, got.Status)
	}
}

func TestBatchBillIDsAreUnique(t *testing.T) {
	svc, _ := newFinanceTestService(t)
	var items []finance.CreateBatchItemDTO
	for i := 0; i < 300; i++ {
		items = append(items, finance.CreateBatchItemDTO{MemberID: fmt.Sprintf("MEM-%d", i), MemberName: "M", Amount: 150})
	}
	created, err := svc.CreateBatchBills(context.Background(), finance.CreateBatchBillsDTO{
		Description: "Annual dues", Due: futureDue(), Bills: items,
	})
	if err != nil {
		t.Fatalf("batch: %v", err)
	}
	if len(created) != 300 {
		t.Fatalf("created %d bills, want 300", len(created))
	}
	seen := map[string]bool{}
	for _, b := range created {
		if seen[b.ID] {
			t.Fatalf("duplicate bill id %s", b.ID)
		}
		seen[b.ID] = true
	}
}

func TestSummaryMatchesBills(t *testing.T) {
	svc, _ := newFinanceTestService(t)
	ctx := context.Background()

	a := mustBill(t, svc, 150, futureDue())   // partially paid
	b := mustBill(t, svc, 150, pastDue())     // overdue, unpaid
	c := mustBill(t, svc, 99.99, futureDue()) // fully paid
	d := mustBill(t, svc, 0.3, futureDue())   // pending, fractional

	mustPay(t, svc, a.ID, 40.25)
	mustPay(t, svc, c.ID, 99.99)

	bills, err := svc.GetAllBills(ctx)
	if err != nil {
		t.Fatal(err)
	}
	sum, err := svc.GetFinanceSummary(ctx)
	if err != nil {
		t.Fatal(err)
	}

	var billed, collected, outstanding float64
	var paid, overdue, pending int
	for _, bill := range bills {
		billed += bill.Amount
		collected += bill.Paid
		outstanding += math.Max(0, bill.Amount-bill.Paid)
		switch bill.Status {
		case "Paid":
			paid++
		case "Overdue":
			overdue++
		default:
			pending++
		}
	}

	if sum.TotalBilled != sumFloat(150, 150, 99.99, 0.3) || sum.TotalBilled != sumFloat(billed) {
		t.Fatalf("totalBilled=%v", sum.TotalBilled)
	}
	if sum.TotalCollected != sumFloat(40.25, 99.99) {
		t.Fatalf("totalCollected=%v", sum.TotalCollected)
	}
	if sum.TotalOutstanding != sumFloat(outstanding) {
		t.Fatalf("totalOutstanding=%v, bills say %v", sum.TotalOutstanding, outstanding)
	}
	if sum.TotalBilled-sum.TotalCollected != sum.TotalOutstanding {
		t.Fatalf("billed - collected (%v) != outstanding (%v)", sum.TotalBilled-sum.TotalCollected, sum.TotalOutstanding)
	}
	if sum.PaidCount != paid || sum.OverdueCount != overdue || sum.PendingCount != pending {
		t.Fatalf("counts summary=%d/%d/%d bills=%d/%d/%d", sum.PaidCount, sum.OverdueCount, sum.PendingCount, paid, overdue, pending)
	}
	if sum.PaidCount+sum.OverdueCount+sum.PendingCount != len(bills) {
		t.Fatalf("status counts do not cover all bills")
	}

	// Single bill checks for the statuses the summary depends on.
	if getBill(t, svc, a.ID).Status != "Partially paid" || getBill(t, svc, b.ID).Status != "Overdue" || getBill(t, svc, d.ID).Status != "Pending" {
		t.Fatal("statuses disagree with expectations")
	}
}

func TestReceiptNumbersAreSequential(t *testing.T) {
	svc, _ := newFinanceTestService(t)
	b := mustBill(t, svc, 300, futureDue())
	for i := 1; i <= 3; i++ {
		p, err := svc.RecordPayment(context.Background(), finance.RecordPaymentDTO{BillID: b.ID, Amount: 100, Method: "Cash"})
		if err != nil {
			t.Fatal(err)
		}
		if want := fmt.Sprintf("REC-%04d", i); p.ReceiptNo != want {
			t.Fatalf("receipt %d = %s, want %s", i, p.ReceiptNo, want)
		}
	}
}

func TestDeleteBillBlockedAfterPayment(t *testing.T) {
	svc, _ := newFinanceTestService(t)
	ctx := context.Background()
	b := mustBill(t, svc, 100, futureDue())
	mustPay(t, svc, b.ID, 10)
	if err := svc.DeleteBill(ctx, b.ID); err == nil {
		t.Fatal("bill with payments was deleted")
	}
}
