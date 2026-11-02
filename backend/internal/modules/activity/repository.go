package activity

import (
	"context"

	"gorm.io/gorm"
)

type Repository interface {
	FindRecent(ctx context.Context, limit int) ([]Activity, error)
	Create(ctx context.Context, a *Activity) error
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &repository{db: db}
}

func (r *repository) FindRecent(ctx context.Context, limit int) ([]Activity, error) {
	if limit <= 0 {
		limit = 40
	}
	var list []Activity
	err := r.db.WithContext(ctx).Order("created_at desc").Limit(limit).Find(&list).Error
	return list, err
}

func (r *repository) Create(ctx context.Context, a *Activity) error {
	return r.db.WithContext(ctx).Create(a).Error
}
