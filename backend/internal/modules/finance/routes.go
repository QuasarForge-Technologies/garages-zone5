package finance

import (
	"garages-zone5-backend/internal/middleware"
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(rg *gin.RouterGroup, handler *Handler, authMiddleware gin.HandlerFunc) {
	group := rg.Group("/finance")
	if authMiddleware != nil {
		group.Use(authMiddleware)
	}

	// Bills
	group.GET("/bills", handler.GetAllBills)
	group.GET("/bills/:id", handler.GetBillByID)
	group.POST("/bills", handler.CreateBill)
	group.POST("/bills/batch", handler.CreateBatchBills)
	group.DELETE("/bills/:id", middleware.RequireRole("Chairman"), handler.DeleteBill)

	// Payments
	group.GET("/payments", handler.GetAllPayments)
	group.POST("/payments", handler.RecordPayment)
	group.POST("/payments/member", handler.RecordMemberPayment)

	// Overview
	group.GET("/summary", handler.GetSummary)
}
