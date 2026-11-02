package middleware

import (
	"log"
	"runtime/debug"

	"garages-zone5-backend/internal/platform/response"

	"github.com/gin-gonic/gin"
)

func RecoveryMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if r := recover(); r != nil {
				log.Printf("[PANIC RECOVERED] %v\nStack: %s\n", r, string(debug.Stack()))
				response.InternalServerError(c, "An unexpected server error occurred")
				c.Abort()
			}
		}()
		c.Next()
	}
}
