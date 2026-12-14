package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"garages-zone5-backend/internal/config"
	"garages-zone5-backend/internal/database"
	"garages-zone5-backend/internal/middleware"
	"garages-zone5-backend/internal/modules/activity"
	"garages-zone5-backend/internal/modules/applications"
	"garages-zone5-backend/internal/modules/auth"
	"garages-zone5-backend/internal/modules/finance"
	"garages-zone5-backend/internal/modules/members"
	"garages-zone5-backend/internal/modules/plots"
	"garages-zone5-backend/internal/modules/users"
	"garages-zone5-backend/internal/modules/workshops"
	"garages-zone5-backend/internal/platform/mailer"
	"garages-zone5-backend/internal/platform/response"

	"github.com/gin-gonic/gin"
)

func main() {
	// 1. Load Configuration
	cfg := config.LoadConfig()

	// 2. Set Gin Mode
	if cfg.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	} else {
		gin.SetMode(gin.DebugMode)
	}

	// 3. Connect to Database & Run Migrations
	db, err := database.Connect(cfg)
	if err != nil {
		log.Fatalf("Fatal: Database connection failed: %v", err)
	}

	// 4. Initialize Repositories
	userRepo := users.NewRepository(db)
	authRepo := auth.NewRepository(userRepo)
	memberRepo := members.NewRepository(db)
	workshopRepo := workshops.NewRepository(db)
	appRepo := applications.NewRepository(db)
	plotRepo := plots.NewRepository(db)
	financeRepo := finance.NewRepository(db)
	activityRepo := activity.NewRepository(db)

	// 5. Initialize Services
	userService := users.NewService(userRepo)
	authService := auth.NewService(authRepo, cfg)
	memberService := members.NewService(memberRepo)
	workshopService := workshops.NewService(workshopRepo)
	appService := applications.NewService(appRepo, memberService)
	plotService := plots.NewService(plotRepo)
	emailService := mailer.NewResendMailer(cfg.ResendAPIKey, cfg.EmailFrom, cfg.ResendOverrideTo)
	financeService := finance.NewService(financeRepo, memberService, emailService)
	activityService := activity.NewService(activityRepo)

	// 6. Initialize Handlers
	userHandler := users.NewHandler(userService)
	authHandler := auth.NewHandler(authService)
	memberHandler := members.NewHandler(memberService)
	workshopHandler := workshops.NewHandler(workshopService)
	appHandler := applications.NewHandler(appService)
	plotHandler := plots.NewHandler(plotService)
	financeHandler := finance.NewHandler(financeService)
	activityHandler := activity.NewHandler(activityService)

	// 7. Setup Router & Global Middlewares
	router := gin.New()
	router.Use(middleware.LoggerMiddleware())
	router.Use(middleware.RecoveryMiddleware())
	router.Use(middleware.CORSMiddleware(cfg))
	router.Use(activity.AuditMiddleware(activityRepo))

	// Health check endpoints
	router.GET("/health", func(c *gin.Context) {
		response.Success(c, http.StatusOK, "GNAG Zone 5 API is healthy", gin.H{
			"status":    "healthy",
			"timestamp": time.Now().UTC().Format(time.RFC3339),
			"env":       cfg.Env,
		})
	})

	apiV1 := router.Group("/api/v1")
	{
		apiV1.GET("/health", func(c *gin.Context) {
			response.Success(c, http.StatusOK, "API v1 online", gin.H{
				"version":   "1.0.0",
				"timestamp": time.Now().UTC().Format(time.RFC3339),
			})
		})

		// JWT Auth middleware instance
		authMiddleware := middleware.AuthMiddleware(cfg)

		// Single unified workspace snapshot endpoint for frontend hydration
		apiV1.GET("/workspace", authMiddleware, func(c *gin.Context) {
			ctx := c.Request.Context()
			membersList, _ := memberService.GetAll(ctx)
			workshopsList, _ := workshopService.GetAll(ctx)
			appsList, _ := appService.GetAll(ctx)
			plotsList, _ := plotService.GetAll(ctx)
			billsList, _ := financeService.GetAllBills(ctx)
			paymentsList, _ := financeService.GetAllPayments(ctx)
			activityList, _ := activityService.GetRecent(ctx, 40)
			paymentCount, _ := financeRepo.CountPayments(ctx)

			response.Success(c, http.StatusOK, "Workspace data retrieved from database", gin.H{
				"members":           membersList,
				"workshops":         workshopsList,
				"applications":      appsList,
				"plots":             plotsList,
				"bills":             billsList,
				"payments":          paymentsList,
				"activity":          activityList,
				"nextReceiptNumber": paymentCount + 1,
			})
		})

		// Endpoint to re-seed database with rich demo data
		apiV1.POST("/workspace/reset", authMiddleware, middleware.RequireRole("Admin"), func(c *gin.Context) {
			if cfg.Env == "production" {
				response.Error(c, http.StatusForbidden, "database reset is disabled in production", nil)
				return
			}
			if err := database.ResetAndSeed(db); err != nil {
				response.InternalServerError(c, fmt.Sprintf("Failed to reset database: %v", err))
				return
			}
			response.Success(c, http.StatusOK, "Database reset and seeded with full GNAG Zone 5 data", nil)
		})

		// Register Module Routes
		auth.RegisterRoutes(apiV1, authHandler, authMiddleware)
		users.RegisterRoutes(apiV1, userHandler, authMiddleware)
		members.RegisterRoutes(apiV1, memberHandler, authMiddleware)
		workshops.RegisterRoutes(apiV1, workshopHandler, authMiddleware)
		applications.RegisterRoutes(apiV1, appHandler, authMiddleware)
		plots.RegisterRoutes(apiV1, plotHandler, authMiddleware)
		finance.RegisterRoutes(apiV1, financeHandler, authMiddleware)
		activity.RegisterRoutes(apiV1, activityHandler, authMiddleware)
	}

	startApprovalDigest(cfg, memberService, emailService)

	// 8. Start HTTP Server with Graceful Shutdown
	serverAddr := fmt.Sprintf(":%s", cfg.Port)
	srv := &http.Server{
		Addr:         serverAddr,
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Printf("🚀 GNAG Zone 5 API server listening on http://localhost%s\n", serverAddr)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Server error: %v", err)
		}
	}()

	// Wait for interrupt signal to gracefully shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("Shutting down server...")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		log.Fatalf("Server forced to shutdown: %v", err)
	}

	log.Println("Server gracefully stopped.")
}
