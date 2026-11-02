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

func (h *Handler) Register(c *gin.Context) {
	var input RegisterDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Validation failed", err.Error())
		return
	}

	result, err := h.service.Register(c.Request.Context(), input)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "User registered successfully", result)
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
		response.InternalServerError(c, err.Error())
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
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Profile retrieved", profile)
}

func (h *Handler) Logout(c *gin.Context) {
	// For stateless JWT, client deletes token; API returns confirmation
	response.Success(c, http.StatusOK, "Logged out successfully", nil)
}
