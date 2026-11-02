package applications

import (
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	group := rg.Group("/applications")

	// Allow public submission of membership applications, protect management
	group.POST("", handler.Create)

	if authMiddleware != nil {
		group.Use(authMiddleware)
	}

	group.GET("", handler.GetAll)
	group.GET("/:id", handler.GetByID)
	group.PUT("/:id/review", handler.Review)
	group.DELETE("/:id", handler.Delete)
}
