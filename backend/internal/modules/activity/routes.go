package activity

import (
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	group := rg.Group("/activity")
	if authMiddleware != nil {
		group.Use(authMiddleware)
	}

	group.GET("", handler.GetRecent)
	group.POST("", handler.Log)
}
