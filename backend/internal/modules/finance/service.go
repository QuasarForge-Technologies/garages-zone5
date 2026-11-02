package finance

import (
	"context"
	"fmt"
	"math/rand"
	"time"

	appErrors "garages-zone5-backend/internal/platform/errors"
)

type Service interface {
	GetAllBills(ctx context.Context) ([]BillDTO, error)
	GetBillByID(ctx context.Context, id string) (*BillDTO, error)
	CreateBill(ctx context.Context, input CreateBillDTO) (*BillDTO, error)
	DeleteBill(ctx context.Context, id string) error

	GetAllPayments(ctx context.Context) ([]PaymentDTO, error)
	RecordPayment(ctx context.Context, input RecordPaymentDTO) (*PaymentDTO, error)
	GetFinanceSummary(ctx context.Context) (*FinanceSummaryDTO, error)
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) GetAllBills(ctx context.Context) ([]BillDTO, error) {
	bills, err := s.repo.FindAllBills(ctx)
	if err != nil {
		return nil, err
	}
	return ToBillDTOList(bills), nil
}

func (s *service) GetBillByID(ctx context.Context, id string) (*BillDTO, error) {
	b, err := s.repo.FindBillByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if b == nil {
		return nil, appErrors.NewNotFoundError("bill not found")
	}
	dto := ToBillDTO(b)
	return &dto, nil
}

func (s *service) CreateBill(ctx context.Context, input CreateBillDTO) (*BillDTO, error) {
	id := fmt.Sprintf("BL-%d%03d", time.Now().Unix()%100000, rand.Intn(1000))
	issued := time.Now().Format("2006-01-02")
	status := "Pending"
	if input.Due < issued {
		status = "Overdue"
	}

	b := &Bill{
		ID:          id,
		MemberID:    input.MemberID,
		MemberName:  input.MemberName,
		Description: input.Description,
		Amount:      input.Amount,
		Paid:        0,
		Issued:      issued,
		Due:         input.Due,
		Status:      status,
	}

	if err := s.repo.CreateBill(ctx, b); err != nil {
		return nil, err
	}

	dto := ToBillDTO(b)
	return &dto, nil
}

func (s *service) DeleteBill(ctx context.Context, id string) error {
	payments, err := s.repo.FindPaymentsByBillID(ctx, id)
	if err != nil {
		return err
	}
	if len(payments) > 0 {
		return appErrors.NewBadRequestError("cannot delete bill that has recorded payments")
	}

	return s.repo.DeleteBill(ctx, id)
}

func (s *service) GetAllPayments(ctx context.Context) ([]PaymentDTO, error) {
	payments, err := s.repo.FindAllPayments(ctx)
	if err != nil {
		return nil, err
	}
	return ToPaymentDTOList(payments), nil
}

func (s *service) RecordPayment(ctx context.Context, input RecordPaymentDTO) (*PaymentDTO, error) {
	bill, err := s.repo.FindBillByID(ctx, input.BillID)
	if err != nil {
		return nil, err
	}
	if bill == nil {
		return nil, appErrors.NewNotFoundError("bill not found")
	}

	remaining := bill.Amount - bill.Paid
	if input.Amount <= 0 || input.Amount > remaining {
		return nil, appErrors.NewBadRequestError(fmt.Sprintf("payment amount must be between 0.01 and remaining balance (%.2f)", remaining))
	}

	count, _ := s.repo.CountPayments(ctx)
	receiptNo := fmt.Sprintf("REC-%04d", count+1)
	paymentID := fmt.Sprintf("PAY-%d%03d", time.Now().Unix()%100000, rand.Intn(1000))
	today := time.Now().Format("2006-01-02")

	payment := &Payment{
		ID:           paymentID,
		ReceiptNo:    receiptNo,
		BillID:       bill.ID,
		MemberID:     bill.MemberID,
		Amount:       input.Amount,
		Date:         today,
		Method:       input.Method,
		Verification: "Verified Record",
	}

	if err := s.repo.CreatePayment(ctx, payment); err != nil {
		return nil, err
	}

	// Update bill paid amount and status
	bill.Paid += input.Amount
	if bill.Paid >= bill.Amount {
		bill.Status = "Paid"
	} else {
		bill.Status = "Partially paid"
	}

	if err := s.repo.UpdateBill(ctx, bill); err != nil {
		return nil, err
	}

	dto := ToPaymentDTO(payment)
	return &dto, nil
}

func (s *service) GetFinanceSummary(ctx context.Context) (*FinanceSummaryDTO, error) {
	bills, err := s.repo.FindAllBills(ctx)
	if err != nil {
		return nil, err
	}

	var summary FinanceSummaryDTO
	for _, b := range bills {
		summary.TotalBilled += b.Amount
		summary.TotalCollected += b.Paid
		switch b.Status {
		case "Paid":
			summary.PaidCount++
		case "Overdue":
			summary.OverdueCount++
		default:
			summary.PendingCount++
		}
	}
	summary.TotalOutstanding = summary.TotalBilled - summary.TotalCollected

	return &summary, nil
}
