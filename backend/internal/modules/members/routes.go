package members

import (
	"garages-zone5-backend/internal/middleware"

	"github.com/gin-gonic/gin"
)

func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	group := rg.Group("/members")
	if authMiddleware != nil {
		group.Use(authMiddleware)
	}

	chairmanOnly := middleware.RequireRole(RoleChairman)
	// Approving, rejecting and returning member records is open to both officers.
	approverOnly := middleware.RequireRole(RoleChairman, RoleSecretary)

	group.GET("", handler.GetAll)
	group.GET("/:id", handler.GetByID)
	group.POST("", handler.Create)
	group.PUT("/:id", handler.Update)
	group.DELETE("/:id", chairmanOnly, handler.Delete)
	group.POST("/:id/approve", approverOnly, handler.Approve)
	group.POST("/:id/reject", approverOnly, handler.Reject)
	group.POST("/:id/return", approverOnly, handler.Return)
	group.POST("/:id/resubmit", handler.Resubmit)
}
