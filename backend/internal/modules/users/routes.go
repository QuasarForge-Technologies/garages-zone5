package users

import (
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	usersGroup := rg.Group("/users")
	if authMiddleware != nil {
		usersGroup.Use(authMiddleware)
	}

	usersGroup.GET("", handler.GetUsers)
	usersGroup.GET("/:id", handler.GetUserByID)
	usersGroup.POST("", handler.CreateUser)
	usersGroup.PUT("/:id", handler.UpdateUser)
	usersGroup.DELETE("/:id", handler.DeleteUser)
}
