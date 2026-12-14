package plots

import (
	"context"
	"errors"

	"gorm.io/gorm"
)

type Repository interface {
	FindAll(ctx context.Context) ([]Plot, error)
	FindByID(ctx context.Context, id string) (*Plot, error)
	Create(ctx context.Context, p *Plot) error
	Update(ctx context.Context, p *Plot) error
	Delete(ctx context.Context, id string) error
	Count(ctx context.Context) (int64, error)
	// Transition applies updates only if the plot still matches where. It reports whether
	// the change happened, so two requests racing for the same plot cannot both win.
	Transition(ctx context.Context, id, where string, args []any, updates map[string]any) (bool, error)
}

type repository struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) Repository {
	return &repository{db: db}
}

func (r *repository) FindAll(ctx context.Context) ([]Plot, error) {
	var list []Plot
	err := r.db.WithContext(ctx).Order("id asc").Find(&list).Error
	return list, err
}

func (r *repository) FindByID(ctx context.Context, id string) (*Plot, error) {
	var p Plot
	err := r.db.WithContext(ctx).First(&p, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &p, nil
}

func (r *repository) Create(ctx context.Context, p *Plot) error {
	return r.db.WithContext(ctx).Create(p).Error
}

func (r *repository) Update(ctx context.Context, p *Plot) error {
	return r.db.WithContext(ctx).Save(p).Error
}

func (r *repository) Transition(ctx context.Context, id, where string, args []any, updates map[string]any) (bool, error) {
	conditions := append([]any{id}, args...)
	res := r.db.WithContext(ctx).Model(&Plot{}).Where("id = ? AND "+where, conditions...).Updates(updates)
	if res.Error != nil {
		return false, res.Error
	}
	return res.RowsAffected == 1, nil
}

func (r *repository) Delete(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Delete(&Plot{}, "id = ?", id).Error
}

func (r *repository) Count(ctx context.Context) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).Model(&Plot{}).Count(&count).Error
	return count, err
}
