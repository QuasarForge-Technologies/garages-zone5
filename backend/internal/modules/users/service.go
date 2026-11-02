package users

import (
	"context"
	"errors"

	appErrors "garages-zone5-backend/internal/platform/errors"
	"garages-zone5-backend/internal/platform/utils"
)

type Service interface {
	GetAllUsers(ctx context.Context) ([]UserResponseDTO, error)
	GetUserByID(ctx context.Context, id uint) (*UserResponseDTO, error)
	CreateUser(ctx context.Context, input CreateUserDTO) (*UserResponseDTO, error)
	UpdateUser(ctx context.Context, id uint, input UpdateUserDTO) (*UserResponseDTO, error)
	DeleteUser(ctx context.Context, id uint) error
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) GetAllUsers(ctx context.Context) ([]UserResponseDTO, error) {
	users, err := s.repo.FindAll(ctx)
	if err != nil {
		return nil, err
	}
	return ToUserResponseDTOList(users), nil
}

func (s *service) GetUserByID(ctx context.Context, id uint) (*UserResponseDTO, error) {
	user, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, appErrors.NewNotFoundError("user not found")
	}
	res := ToUserResponseDTO(user)
	return &res, nil
}

func (s *service) CreateUser(ctx context.Context, input CreateUserDTO) (*UserResponseDTO, error) {
	existing, err := s.repo.FindByEmail(ctx, input.Email)
	if err != nil {
		return nil, err
	}
	if existing != nil {
		return nil, appErrors.NewBadRequestError("email is already registered")
	}

	hash, err := utils.HashPassword(input.Password)
	if err != nil {
		return nil, errors.New("failed to hash password")
	}

	role := input.Role
	if role == "" {
		role = "Member"
	}
	status := input.Status
	if status == "" {
		status = "Active"
	}

	user := &User{
		Name:         input.Name,
		Email:        input.Email,
		PasswordHash: hash,
		Role:         role,
		Status:       status,
	}

	if err := s.repo.Create(ctx, user); err != nil {
		return nil, err
	}

	res := ToUserResponseDTO(user)
	return &res, nil
}

func (s *service) UpdateUser(ctx context.Context, id uint, input UpdateUserDTO) (*UserResponseDTO, error) {
	user, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, appErrors.NewNotFoundError("user not found")
	}

	if input.Email != "" && input.Email != user.Email {
		existing, err := s.repo.FindByEmail(ctx, input.Email)
		if err != nil {
			return nil, err
		}
		if existing != nil && existing.ID != id {
			return nil, appErrors.NewBadRequestError("email is already in use by another user")
		}
		user.Email = input.Email
	}

	if input.Name != "" {
		user.Name = input.Name
	}
	if input.Role != "" {
		user.Role = input.Role
	}
	if input.Status != "" {
		user.Status = input.Status
	}
	if input.Password != "" {
		hash, err := utils.HashPassword(input.Password)
		if err != nil {
			return nil, errors.New("failed to hash password")
		}
		user.PasswordHash = hash
	}

	if err := s.repo.Update(ctx, user); err != nil {
		return nil, err
	}

	res := ToUserResponseDTO(user)
	return &res, nil
}

func (s *service) DeleteUser(ctx context.Context, id uint) error {
	user, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if user == nil {
		return appErrors.NewNotFoundError("user not found")
	}

	return s.repo.Delete(ctx, id)
}
