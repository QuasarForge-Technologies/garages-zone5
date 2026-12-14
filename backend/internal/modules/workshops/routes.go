package workshops

import (
	"garages-zone5-backend/internal/middleware"
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	group := rg.Group("/workshops")
	if authMiddleware != nil {
		group.Use(authMiddleware)
	}

	group.GET("", handler.GetAll)
	group.GET("/:id", handler.GetByID)
	group.POST("", handler.Create)
	group.PUT("/:id", handler.Update)
	group.DELETE("/:id", middleware.RequireRole("Chairman"), handler.Delete)
}
