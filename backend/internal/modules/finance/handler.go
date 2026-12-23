package finance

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

func (h *Handler) GetAllBills(c *gin.Context) {
	data, err := h.service.GetAllBills(c.Request.Context())
	if err != nil {
		response.InternalServerError(c, err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Bills retrieved successfully", data)
}

func (h *Handler) GetBillByID(c *gin.Context) {
	id := c.Param("id")
	data, err := h.service.GetBillByID(c.Request.Context(), id)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Bill retrieved successfully", data)
}

func (h *Handler) CreateBill(c *gin.Context) {
	var input CreateBillDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Invalid input", err.Error())
		return
	}

	data, err := h.service.CreateBill(c.Request.Context(), input)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Bill created successfully", data)
}

func (h *Handler) CreateBatchBills(c *gin.Context) {
	var input CreateBatchBillsDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Invalid input", err.Error())
		return
	}

	data, err := h.service.CreateBatchBills(c.Request.Context(), input)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Bills created successfully", data)
}

func (h *Handler) DeleteBill(c *gin.Context) {
	id := c.Param("id")
	if err := h.service.DeleteBill(c.Request.Context(), id); err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Bill deleted successfully", nil)
}

func (h *Handler) GetAllPayments(c *gin.Context) {
	data, err := h.service.GetAllPayments(c.Request.Context())
	if err != nil {
		response.InternalServerError(c, err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Payments retrieved successfully", data)
}

func (h *Handler) RecordPayment(c *gin.Context) {
	var input RecordPaymentDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Invalid input", err.Error())
		return
	}

	data, err := h.service.RecordPayment(c.Request.Context(), input)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Payment recorded successfully", data)
}

func (h *Handler) GetSummary(c *gin.Context) {
	data, err := h.service.GetFinanceSummary(c.Request.Context())
	if err != nil {
		response.InternalServerError(c, err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Finance summary calculated", data)
}

// RecordMemberPayment handles POST /finance/payments/member: one payment against a member's cumulative balance.
func (h *Handler) RecordMemberPayment(c *gin.Context) {
	var input RecordMemberPaymentDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Invalid input", err.Error())
		return
	}

	data, err := h.service.RecordMemberPayment(c.Request.Context(), input)
	if err != nil {
		var appErr *appErrors.AppError
		if errors.As(err, &appErr) {
			response.Error(c, appErr.StatusCode, appErr.Message, nil)
			return
		}
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Payment recorded against member balance", data)
}
