package auth

import (
	"github.com/gin-gonic/gin"
)

// RegisterRoutes exposes sign-in only. Accounts are provisioned by an operator
// with cmd/createuser; there is no public sign-up.
func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	authGroup := rg.Group("/auth")
	{
		authGroup.POST("/login", handler.Login)

		if authMiddleware != nil {
			protected := authGroup.Group("")
			protected.Use(authMiddleware)
			protected.GET("/me", handler.Me)
			protected.POST("/logout", handler.Logout)
			protected.PUT("/password", handler.ChangePassword)
		}
	}
}
