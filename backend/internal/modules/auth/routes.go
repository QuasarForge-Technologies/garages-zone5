package auth

import (
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	authGroup := rg.Group("/auth")
	{
		authGroup.POST("/register", handler.Register)
		authGroup.POST("/login", handler.Login)

		if authMiddleware != nil {
			protected := authGroup.Group("")
			protected.Use(authMiddleware)
			protected.GET("/me", handler.Me)
			protected.POST("/logout", handler.Logout)
		}
	}
}
