package auth

import (
	"context"
	"errors"

	"garages-zone5-backend/internal/config"
	"garages-zone5-backend/internal/modules/users"
	appErrors "garages-zone5-backend/internal/platform/errors"
	"garages-zone5-backend/internal/platform/utils"
)

type Service interface {
	Register(ctx context.Context, input RegisterDTO) (*AuthResponseDTO, error)
	Login(ctx context.Context, input LoginDTO) (*AuthResponseDTO, error)
	GetProfile(ctx context.Context, userID uint) (*users.UserResponseDTO, error)
}

type service struct {
	repo Repository
	cfg  *config.Config
}

func NewService(repo Repository, cfg *config.Config) Service {
	return &service{repo: repo, cfg: cfg}
}

func (s *service) Register(ctx context.Context, input RegisterDTO) (*AuthResponseDTO, error) {
	existing, err := s.repo.FindByEmail(ctx, input.Email)
	if err != nil {
		return nil, err
	}
	if existing != nil {
		return nil, appErrors.NewBadRequestError("email address is already in use")
	}

	hash, err := utils.HashPassword(input.Password)
	if err != nil {
		return nil, errors.New("failed to hash password")
	}

	role := input.Role
	if role == "" {
		role = "Member"
	}

	newUser := &users.User{
		Name:         input.Name,
		Email:        input.Email,
		PasswordHash: hash,
		Role:         role,
		Status:       "Active",
	}

	if err := s.repo.Create(ctx, newUser); err != nil {
		return nil, err
	}

	token, err := utils.GenerateJWT(newUser.ID, newUser.Email, newUser.Role, newUser.Name, s.cfg.JWTSecret, s.cfg.JWTExpirationHours)
	if err != nil {
		return nil, errors.New("failed to generate access token")
	}

	return &AuthResponseDTO{
		Token: token,
		User:  users.ToUserResponseDTO(newUser),
	}, nil
}

func (s *service) Login(ctx context.Context, input LoginDTO) (*AuthResponseDTO, error) {
	user, err := s.repo.FindByEmail(ctx, input.Email)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, appErrors.NewUnauthorizedError("invalid email or password")
	}

	if user.Status != "Active" {
		return nil, appErrors.NewForbiddenError("account is inactive or suspended")
	}

	if !utils.CheckPasswordHash(input.Password, user.PasswordHash) {
		return nil, appErrors.NewUnauthorizedError("invalid email or password")
	}

	token, err := utils.GenerateJWT(user.ID, user.Email, user.Role, user.Name, s.cfg.JWTSecret, s.cfg.JWTExpirationHours)
	if err != nil {
		return nil, errors.New("failed to generate access token")
	}

	return &AuthResponseDTO{
		Token: token,
		User:  users.ToUserResponseDTO(user),
	}, nil
}

func (s *service) GetProfile(ctx context.Context, userID uint) (*users.UserResponseDTO, error) {
	user, err := s.repo.FindByID(ctx, userID)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, appErrors.NewNotFoundError("user not found")
	}

	res := users.ToUserResponseDTO(user)
	return &res, nil
}
