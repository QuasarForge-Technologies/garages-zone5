package auth

import (
	"errors"
	"net/http"

	appErrors "garages-zone5-backend/internal/platform/errors"
	"garages-zone5-backend/internal/platform/response"

	"github.com/gin-gonic/gin"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) Login(c *gin.Context) {
	var input LoginDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Validation failed", err.Error())
		return
	}

	result, err := h.service.Login(c.Request.Context(), input)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, "sign-in failed")
		return
	}

	response.Success(c, http.StatusOK, "Login successful", result)
}

func (h *Handler) Me(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Unauthorized(c, "Authentication required")
		return
	}

	userID, ok := val.(uint)
	if !ok {
		response.Unauthorized(c, "Invalid user session")
		return
	}

	profile, err := h.service.GetProfile(c.Request.Context(), userID)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, "failed to load profile")
		return
	}

	response.Success(c, http.StatusOK, "Profile retrieved", profile)
}

func (h *Handler) Logout(c *gin.Context) {
	// Tokens are stateless; the client discards its token. Returning success keeps the contract simple.
	response.Success(c, http.StatusOK, "Logged out successfully", nil)
}

// ChangePassword handles PUT /auth/password for the signed-in user.
func (h *Handler) ChangePassword(c *gin.Context) {
	val, exists := c.Get("userID")
	userID, ok := val.(uint)
	if !exists || !ok {
		response.Unauthorized(c, "Authentication required")
		return
	}

	var input ChangePasswordDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Current password and a new password of at least 12 characters are required", nil)
		return
	}

	if err := h.service.ChangePassword(c.Request.Context(), userID, input); err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, "failed to change password")
		return
	}

	response.Success(c, http.StatusOK, "Password changed", nil)
}
