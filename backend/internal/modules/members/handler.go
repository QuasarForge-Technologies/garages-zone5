package members

import (
	"context"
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

func (h *Handler) GetAll(c *gin.Context) {
	data, err := h.service.GetAll(c.Request.Context())
	if err != nil {
		response.InternalServerError(c, err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Members retrieved successfully", data)
}

func (h *Handler) GetByID(c *gin.Context) {
	id := c.Param("id")
	data, err := h.service.GetByID(c.Request.Context(), id)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Member retrieved successfully", data)
}

func (h *Handler) Create(c *gin.Context) {
	var input CreateMemberDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Invalid input", err.Error())
		return
	}

	data, err := h.service.Create(c.Request.Context(), input, c.GetString("role"))
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Member registered successfully", data)
}

func (h *Handler) Update(c *gin.Context) {
	id := c.Param("id")
	var input UpdateMemberDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Invalid input", err.Error())
		return
	}

	data, err := h.service.Update(c.Request.Context(), id, input, c.GetString("role"))
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Member updated successfully", data)
}

func (h *Handler) Delete(c *gin.Context) {
	id := c.Param("id")
	if err := h.service.Delete(c.Request.Context(), id); err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Member deleted successfully", nil)
}

func (h *Handler) Approve(c *gin.Context) {
	h.decide(c, h.service.Approve, "Member approved and activated")
}

func (h *Handler) Return(c *gin.Context) {
	var input ReturnMemberDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "A note explaining the correction is required", err.Error())
		return
	}
	data, err := h.service.Return(c.Request.Context(), c.Param("id"), input.Note)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Member returned to the secretary", data)
}

func (h *Handler) Resubmit(c *gin.Context) {
	h.decide(c, func(ctx context.Context, id string) (*MemberResponseDTO, error) {
		return h.service.Resubmit(ctx, id)
	}, "Member resubmitted for approval")
}

func (h *Handler) Reject(c *gin.Context) {
	h.decide(c, h.service.Reject, "Member application rejected")
}

func (h *Handler) decide(c *gin.Context, action func(ctx context.Context, id string) (*MemberResponseDTO, error), message string) {
	data, err := action(c.Request.Context(), c.Param("id"))
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}
	response.Success(c, http.StatusOK, message, data)
}
