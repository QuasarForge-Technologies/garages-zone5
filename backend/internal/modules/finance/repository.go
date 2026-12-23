package finance

import (
	"context"
	"errors"
	"fmt"
	"math"

	appErrors "garages-zone5-backend/internal/platform/errors"

	"gorm.io/gorm"
)

type Repository interface {
	FindAllBills(ctx context.Context) ([]Bill, error)
	FindBillByID(ctx context.Context, id string) (*Bill, error)
	CreateBill(ctx context.Context, b *Bill) error
	UpdateBill(ctx context.Context, b *Bill) error
	DeleteBill(ctx context.Context, id string) error

	FindAllPayments(ctx context.Context) ([]Payment, error)
	FindPaymentsByBillID(ctx context.Context, billID string) ([]Payment, error)
	FindPaymentByID(ctx context.Context, id string) (*Payment, error)
	CreatePayment(ctx context.Context, p *Payment) error
	CountPayments(ctx context.Context) (int64, error)

	// RecordPaymentTx records a payment and applies it to the bill in one transaction.
	RecordPaymentTx(ctx context.Context, billID string, amount float64, method, date string) (*Bill, *Payment, error)
	// RecordMemberPaymentTx spreads one payment over a member's open bills, oldest first.
	// It returns the payments created and the member's balance left afterwards.
	RecordMemberPaymentTx(ctx context.Context, memberID string, amount float64, method, date string) ([]Payment, float64, error)
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &repository{db: db}
}

func (r *repository) FindAllBills(ctx context.Context) ([]Bill, error) {
	var list []Bill
	err := r.db.WithContext(ctx).Order("created_at desc").Find(&list).Error
	return list, err
}

func (r *repository) FindBillByID(ctx context.Context, id string) (*Bill, error) {
	var b Bill
	err := r.db.WithContext(ctx).First(&b, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &b, nil
}

func (r *repository) CreateBill(ctx context.Context, b *Bill) error {
	return r.db.WithContext(ctx).Create(b).Error
}

func (r *repository) UpdateBill(ctx context.Context, b *Bill) error {
	return r.db.WithContext(ctx).Save(b).Error
}

func (r *repository) DeleteBill(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Delete(&Bill{}, "id = ?", id).Error
}

func (r *repository) FindAllPayments(ctx context.Context) ([]Payment, error) {
	var list []Payment
	err := r.db.WithContext(ctx).Order("created_at desc").Find(&list).Error
	return list, err
}

func (r *repository) FindPaymentsByBillID(ctx context.Context, billID string) ([]Payment, error) {
	var list []Payment
	err := r.db.WithContext(ctx).Where("bill_id = ?", billID).Order("created_at desc").Find(&list).Error
	return list, err
}

func (r *repository) FindPaymentByID(ctx context.Context, id string) (*Payment, error) {
	var p Payment
	err := r.db.WithContext(ctx).First(&p, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &p, nil
}

func (r *repository) CreatePayment(ctx context.Context, p *Payment) error {
	return r.db.WithContext(ctx).Create(p).Error
}

func (r *repository) CountPayments(ctx context.Context) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).Model(&Payment{}).Count(&count).Error
	return count, err
}

// RecordPaymentTx checks the remaining balance, stores the payment and updates the bill
// atomically. The bill update only applies if its version is unchanged, so two payments
// racing on the same bill cannot both succeed against the same remaining balance.
func (r *repository) RecordPaymentTx(ctx context.Context, billID string, amount float64, method, date string) (*Bill, *Payment, error) {
	var outBill Bill
	var outPayment Payment

	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var bill Bill
		if err := tx.First(&bill, "id = ?", billID).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return appErrors.NewNotFoundError("bill not found")
			}
			return err
		}

		remaining := roundMoney(bill.Amount - bill.Paid)
		if amount > remaining {
			return appErrors.NewBadRequestError(fmt.Sprintf("payment amount must be between 0.01 and the remaining balance (%.2f)", remaining))
		}

		// Totals for the receipt: the member's bills (or this bill alone if it has no member), before this payment.
		snapBills := []Bill{bill}
		if bill.MemberID != "" {
			snapBills = nil
			if err := tx.Where("member_id = ?", bill.MemberID).Find(&snapBills).Error; err != nil {
				return err
			}
		}
		snapBilled, snapPaid, snapLeft := snapshotTotals(snapBills, amount)

		newPaid := roundMoney(bill.Paid + amount)
		newStatus := billStatus(bill.Amount, newPaid, bill.Due, date)

		res := tx.Model(&Bill{}).
			Where("id = ? AND version = ?", bill.ID, bill.Version).
			Updates(map[string]interface{}{"paid": newPaid, "status": newStatus, "version": bill.Version + 1})
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected != 1 {
			return ErrConcurrentUpdate
		}

		var count int64
		if err := tx.Model(&Payment{}).Count(&count).Error; err != nil {
			return err
		}
		payment := Payment{
			ID:           newID("PAY"),
			ReceiptNo:    fmt.Sprintf("REC-%04d", count+1),
			BillID:       bill.ID,
			MemberID:     bill.MemberID,
			Amount:       amount,
			Date:         date,
			Method:       method,
			Verification: "Verified Record",
		}
		setSnapshot(&payment, snapBilled, snapPaid, snapLeft)
		if err := tx.Create(&payment).Error; err != nil {
			return err
		}

		bill.Paid = newPaid
		bill.Status = newStatus
		bill.Version++
		outBill, outPayment = bill, payment
		return nil
	})
	if err != nil {
		return nil, nil, err
	}
	return &outBill, &outPayment, nil
}

func (r *repository) RecordMemberPaymentTx(ctx context.Context, memberID string, amount float64, method, date string) ([]Payment, float64, error) {
	var outPayments []Payment
	var remainingAfter float64

	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var bills []Bill
		if err := tx.Where("member_id = ?", memberID).
			Order("issued ASC, created_at ASC, id ASC").Find(&bills).Error; err != nil {
			return err
		}

		var open []Bill
		var totalRemaining float64
		for _, b := range bills {
			rem := roundMoney(b.Amount - b.Paid)
			if rem > 0 {
				open = append(open, b)
				totalRemaining = roundMoney(totalRemaining + rem)
			}
		}
		if len(open) == 0 {
			return appErrors.NewBadRequestError("this member has no outstanding bills")
		}
		if amount > totalRemaining {
			return appErrors.NewBadRequestError(fmt.Sprintf("payment amount must be between 0.01 and the member's outstanding balance (%.2f)", totalRemaining))
		}

		var count int64
		if err := tx.Model(&Payment{}).Count(&count).Error; err != nil {
			return err
		}
		nextReceipt := count + 1

		memberBilled, memberPaid, memberLeft := snapshotTotals(bills, amount)

		left := amount
		for _, b := range open {
			if left <= 0 {
				break
			}
			rem := roundMoney(b.Amount - b.Paid)
			take := roundMoney(math.Min(rem, left))
			newPaid := roundMoney(b.Paid + take)
			newStatus := billStatus(b.Amount, newPaid, b.Due, date)

			res := tx.Model(&Bill{}).
				Where("id = ? AND version = ?", b.ID, b.Version).
				Updates(map[string]interface{}{"paid": newPaid, "status": newStatus, "version": b.Version + 1})
			if res.Error != nil {
				return res.Error
			}
			if res.RowsAffected != 1 {
				return ErrConcurrentUpdate
			}

			payment := Payment{
				ID:           newID("PAY"),
				ReceiptNo:    fmt.Sprintf("REC-%04d", nextReceipt),
				BillID:       b.ID,
				MemberID:     b.MemberID,
				Amount:       take,
				Date:         date,
				Method:       method,
				Verification: "Verified Record",
			}
			nextReceipt++
			setSnapshot(&payment, memberBilled, memberPaid, memberLeft)
			if err := tx.Create(&payment).Error; err != nil {
				return err
			}
			outPayments = append(outPayments, payment)
			left = roundMoney(left - take)
		}

		remainingAfter = roundMoney(totalRemaining - amount)
		return nil
	})
	if err != nil {
		return nil, 0, err
	}
	return outPayments, remainingAfter, nil
}

// snapshotTotals sums what the bills say (billed and paid) and adds the payment being recorded.
func snapshotTotals(bills []Bill, extraPaid float64) (billed, paid, left float64) {
	for _, b := range bills {
		billed = roundMoney(billed + b.Amount)
		paid = roundMoney(paid + b.Paid)
	}
	paid = roundMoney(paid + extraPaid)
	left = roundMoney(billed - paid)
	return billed, paid, left
}

func setSnapshot(p *Payment, billed, paid, left float64) {
	p.TotalBilled = &billed
	p.TotalPaid = &paid
	p.BalanceLeft = &left
}
