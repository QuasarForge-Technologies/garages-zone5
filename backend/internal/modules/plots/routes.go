package plots

import (
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	group := rg.Group("/plots")
	if authMiddleware != nil {
		group.Use(authMiddleware)
	}

	group.GET("", handler.GetAll)
	group.GET("/:id", handler.GetByID)
	group.POST("", handler.Create)
	group.PUT("/:id", handler.Update)
	group.POST("/:id/allocate", handler.Allocate)
	group.POST("/:id/mark-owned", handler.MarkOwned)
	group.DELETE("/:id", handler.Delete)
}
