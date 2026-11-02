package workshops

import (
	"context"
	"errors"

	"gorm.io/gorm"
)

type Repository interface {
	FindAll(ctx context.Context) ([]Workshop, error)
	FindByID(ctx context.Context, id string) (*Workshop, error)
	Create(ctx context.Context, w *Workshop) error
	Update(ctx context.Context, w *Workshop) error
	Delete(ctx context.Context, id string) error
	Count(ctx context.Context) (int64, error)
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &repository{db: db}
}

func (r *repository) FindAll(ctx context.Context) ([]Workshop, error) {
	var list []Workshop
	err := r.db.WithContext(ctx).Order("name asc").Find(&list).Error
	return list, err
}

func (r *repository) FindByID(ctx context.Context, id string) (*Workshop, error) {
	var w Workshop
	err := r.db.WithContext(ctx).First(&w, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &w, nil
}

func (r *repository) Create(ctx context.Context, w *Workshop) error {
	return r.db.WithContext(ctx).Create(w).Error
}

func (r *repository) Update(ctx context.Context, w *Workshop) error {
	return r.db.WithContext(ctx).Save(w).Error
}

func (r *repository) Delete(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Delete(&Workshop{}, "id = ?", id).Error
}

func (r *repository) Count(ctx context.Context) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).Model(&Workshop{}).Count(&count).Error
	return count, err
}
