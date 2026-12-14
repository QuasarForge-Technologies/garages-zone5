package plots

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
	response.Success(c, http.StatusOK, "Plots retrieved successfully", data)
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
	response.Success(c, http.StatusOK, "Plot retrieved successfully", data)
}

func (h *Handler) Create(c *gin.Context) {
	var input CreatePlotDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Invalid input", err.Error())
		return
	}

	data, err := h.service.Create(c.Request.Context(), input)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Plot added successfully", data)
}

func (h *Handler) Update(c *gin.Context) {
	id := c.Param("id")
	var input UpdatePlotDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Invalid input", err.Error())
		return
	}

	data, err := h.service.Update(c.Request.Context(), id, input)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Plot updated successfully", data)
}

func (h *Handler) Allocate(c *gin.Context) {
	id := c.Param("id")
	var input AllocatePlotDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Invalid input", err.Error())
		return
	}

	data, err := h.service.Allocate(c.Request.Context(), id, input.MemberID, actorFrom(c))
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	if actorFrom(c).isChairman() {
		response.Success(c, http.StatusOK, "Plot allocated successfully", data)
		return
	}
	response.Success(c, http.StatusOK, "Allocation requested; the chairman will review it", data)
}

func (h *Handler) MarkOwned(c *gin.Context) {
	id := c.Param("id")
	data, err := h.service.MarkOwned(c.Request.Context(), id, actorFrom(c))
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	if actorFrom(c).isChairman() {
		response.Success(c, http.StatusOK, "Plot status updated to owned", data)
		return
	}
	response.Success(c, http.StatusOK, "Owned status requested; the chairman will review it", data)
}

func (h *Handler) Approve(c *gin.Context) {
	h.decide(c, h.service.Approve, "Plot request approved")
}

func (h *Handler) Reject(c *gin.Context) {
	h.decide(c, h.service.Reject, "Plot request rejected")
}

func (h *Handler) decide(c *gin.Context, action func(ctx context.Context, id string) (*PlotDTO, error), message string) {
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

func actorFrom(c *gin.Context) Actor {
	return Actor{Role: c.GetString("role"), Name: c.GetString("name")}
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

	response.Success(c, http.StatusOK, "Plot removed from inventory", nil)
}
