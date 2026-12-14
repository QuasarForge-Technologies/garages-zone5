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

	// Only the Chairman decides applications and removes records.
	chairmanOnly := middleware.RequireRole("Chairman")

	group.GET("", handler.GetAll)
	group.GET("/:id", handler.GetByID)
	group.PUT("/:id/review", chairmanOnly, handler.Review)
	group.DELETE("/:id", chairmanOnly, handler.Delete)
}
