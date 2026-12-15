package auth

import (
	"context"
	"errors"
	"net/http"
	"strings"

	"garages-zone5-backend/internal/config"
	"garages-zone5-backend/internal/modules/users"
	appErrors "garages-zone5-backend/internal/platform/errors"
	"garages-zone5-backend/internal/platform/utils"
)

// dummyHash is compared against when an email is unknown, so a missing account
// costs the same bcrypt time as a wrong password (no timing-based enumeration).
var dummyHash, _ = utils.HashPassword("unused-placeholder-password")

type Service interface {
	Login(ctx context.Context, input LoginDTO) (*AuthResponseDTO, error)
	GetProfile(ctx context.Context, userID uint) (*users.UserResponseDTO, error)
	ChangePassword(ctx context.Context, userID uint, input ChangePasswordDTO) error
}

type service struct {
	repo    Repository
	cfg     *config.Config
	limiter *loginLimiter
}

func NewService(repo Repository, cfg *config.Config) Service {
	return &service{repo: repo, cfg: cfg, limiter: newLoginLimiter()}
}

func (s *service) Login(ctx context.Context, input LoginDTO) (*AuthResponseDTO, error) {
	key := strings.ToLower(strings.TrimSpace(input.Email))

	if s.limiter.isLocked(key) {
		return nil, appErrors.NewAppError(http.StatusTooManyRequests,
			"too many failed sign-in attempts; try again in 15 minutes", nil)
	}

	user, err := s.repo.FindByEmail(ctx, input.Email)
	if err != nil {
		return nil, err
	}

	hash := dummyHash
	if user != nil {
		hash = user.PasswordHash
	}
	if !utils.CheckPasswordHash(input.Password, hash) || user == nil {
		s.limiter.recordFailure(key)
		return nil, appErrors.NewUnauthorizedError("invalid email or password")
	}

	// Checked only after the password is verified, so status is not revealed to anyone guessing.
	if user.Status != "Active" {
		return nil, appErrors.NewForbiddenError("this account is inactive")
	}

	s.limiter.reset(key)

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
	if user == nil || user.Status != "Active" {
		return nil, appErrors.NewUnauthorizedError("session is no longer valid")
	}

	res := users.ToUserResponseDTO(user)
	return &res, nil
}

// ChangePassword replaces the signed-in user's password after checking the current one.
func (s *service) ChangePassword(ctx context.Context, userID uint, input ChangePasswordDTO) error {
	user, err := s.repo.FindByID(ctx, userID)
	if err != nil {
		return err
	}
	if user == nil || user.Status != "Active" {
		return appErrors.NewUnauthorizedError("session is no longer valid")
	}

	key := "password:" + strings.ToLower(user.Email)
	if s.limiter.isLocked(key) {
		return appErrors.NewAppError(http.StatusTooManyRequests,
			"too many failed attempts; try again in 15 minutes", nil)
	}
	if !utils.CheckPasswordHash(input.CurrentPassword, user.PasswordHash) {
		s.limiter.recordFailure(key)
		return appErrors.NewBadRequestError("current password is incorrect")
	}
	if input.NewPassword == input.CurrentPassword {
		return appErrors.NewBadRequestError("new password must be different from the current password")
	}

	hash, err := utils.HashPassword(input.NewPassword)
	if err != nil {
		return errors.New("failed to secure new password")
	}
	user.PasswordHash = hash
	s.limiter.reset(key)
	return s.repo.Update(ctx, user)
}
