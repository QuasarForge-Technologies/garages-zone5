package auth

import (
	"context"
	"garages-zone5-backend/internal/modules/users"
)

type Repository interface {
	FindByEmail(ctx context.Context, email string) (*users.User, error)
	FindByID(ctx context.Context, id uint) (*users.User, error)
	Create(ctx context.Context, user *users.User) error
	Update(ctx context.Context, user *users.User) error
}

type repository struct {
	userRepo users.Repository
}

func NewRepository(userRepo users.Repository) Repository {
	return &repository{userRepo: userRepo}
}

func (r *repository) FindByEmail(ctx context.Context, email string) (*users.User, error) {
	return r.userRepo.FindByEmail(ctx, email)
}

func (r *repository) FindByID(ctx context.Context, id uint) (*users.User, error) {
	return r.userRepo.FindByID(ctx, id)
}

func (r *repository) Create(ctx context.Context, user *users.User) error {
	return r.userRepo.Create(ctx, user)
}

func (r *repository) Update(ctx context.Context, user *users.User) error {
	return r.userRepo.Update(ctx, user)
}
