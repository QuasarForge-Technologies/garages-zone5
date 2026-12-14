package users

import (
	"garages-zone5-backend/internal/middleware"

	"github.com/gin-gonic/gin"
)

func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	usersGroup := rg.Group("/users")
	if authMiddleware != nil {
		usersGroup.Use(authMiddleware)
	}

	// Reading users is open to any authenticated user; managing accounts is Admin-only.
	usersGroup.GET("", handler.GetUsers)
	usersGroup.GET("/:id", handler.GetUserByID)
	adminOnly := middleware.RequireRole("Admin")
	usersGroup.POST("", adminOnly, handler.CreateUser)
	usersGroup.PUT("/:id", adminOnly, handler.UpdateUser)
	usersGroup.DELETE("/:id", adminOnly, handler.DeleteUser)
}
