package plots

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

	data, err := h.service.Allocate(c.Request.Context(), id, input.MemberID)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Plot allocated successfully", data)
}

func (h *Handler) MarkOwned(c *gin.Context) {
	id := c.Param("id")
	data, err := h.service.MarkOwned(c.Request.Context(), id)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Plot status updated to owned", data)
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
