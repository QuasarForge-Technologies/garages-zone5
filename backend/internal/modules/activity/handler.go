package activity

import (
	"net/http"
	"strconv"

	"garages-zone5-backend/internal/platform/response"

	"github.com/gin-gonic/gin"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) GetRecent(c *gin.Context) {
	limitStr := c.DefaultQuery("limit", "40")
	limit, _ := strconv.Atoi(limitStr)

	data, err := h.service.GetRecent(c.Request.Context(), limit)
	if err != nil {
		response.InternalServerError(c, err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Recent activity retrieved", data)
}

func (h *Handler) Log(c *gin.Context) {
	var input CreateActivityDTO
	if err := c.ShouldBindJSON(&input); err != nil {
		response.BadRequest(c, "Invalid input", err.Error())
		return
	}

	data, err := h.service.Log(c.Request.Context(), input)
	if err != nil {
		response.InternalServerError(c, err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Activity logged", data)
}
