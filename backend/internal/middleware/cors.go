package middleware

import (
	"time"

	"garages-zone5-backend/internal/config"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func CORSMiddleware(cfg *config.Config) gin.HandlerFunc {
	corsConfig := cors.Config{
		AllowOrigins:     cfg.AllowedOrigins,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization", "X-Requested-With"},
		ExposeHeaders:    []string{"Content-Length", "Content-Type"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}

	// In development, also accept wildcard if configured or localhost
	if cfg.Env == "development" {
		corsConfig.AllowOriginFunc = func(origin string) bool {
			return true // Allow all origins in development for easy local frontend pairing
		}
	}

	return cors.New(corsConfig)
}
