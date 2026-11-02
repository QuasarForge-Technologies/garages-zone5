package finance

import (
	"context"
	"errors"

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
