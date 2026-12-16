package applications

import (
	"garages-zone5-backend/internal/middleware"

	"github.com/gin-gonic/gin"
)

func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	group := rg.Group("/applications")

	// Allow public submission of membership applications, protect management
	group.POST("", handler.Create)

	if authMiddleware != nil {
		group.Use(authMiddleware)
	}

	// Both officers decide applications; only the Chairman removes records.
	approverOnly := middleware.RequireRole("Chairman", "Secretary")
	chairmanOnly := middleware.RequireRole("Chairman")

	group.GET("", handler.GetAll)
	group.GET("/:id", handler.GetByID)
	group.PUT("/:id/review", approverOnly, handler.Review)
	group.DELETE("/:id", chairmanOnly, handler.Delete)
}
