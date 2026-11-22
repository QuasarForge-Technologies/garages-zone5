package tests

import (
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

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func SetupTestRouter() (*gin.Engine, *gorm.DB, *config.Config) {
	gin.SetMode(gin.TestMode)

	cfg := &config.Config{
		Port:               "8080",
		Env:                "test",
		DBDriver:           "sqlite",
		DBName:             ":memory:", // In-memory database for fast, isolated tests
		JWTSecret:          "test-secret-key-12345",
		JWTExpirationHours: 2,
		AllowedOrigins:     []string{"*"},
	}

	db, err := database.Connect(cfg)
	if err != nil {
		panic(err)
	}

	userRepo := users.NewRepository(db)
	authRepo := auth.NewRepository(userRepo)
	memberRepo := members.NewRepository(db)
	workshopRepo := workshops.NewRepository(db)
	appRepo := applications.NewRepository(db)
	plotRepo := plots.NewRepository(db)
	financeRepo := finance.NewRepository(db)
	activityRepo := activity.NewRepository(db)

	userService := users.NewService(userRepo)
	authService := auth.NewService(authRepo, cfg)
	memberService := members.NewService(memberRepo)
	workshopService := workshops.NewService(workshopRepo)
	appService := applications.NewService(appRepo, memberService)
	plotService := plots.NewService(plotRepo)
	financeService := finance.NewService(financeRepo, memberService, mailer.NewResendMailer("", "", ""))
	activityService := activity.NewService(activityRepo)

	userHandler := users.NewHandler(userService)
	authHandler := auth.NewHandler(authService)
	memberHandler := members.NewHandler(memberService)
	workshopHandler := workshops.NewHandler(workshopService)
	appHandler := applications.NewHandler(appService)
	plotHandler := plots.NewHandler(plotService)
	financeHandler := finance.NewHandler(financeService)
	activityHandler := activity.NewHandler(activityService)

	router := gin.New()
	router.Use(gin.Recovery())

	apiV1 := router.Group("/api/v1")
	authMiddleware := middleware.AuthMiddleware(cfg)

	auth.RegisterRoutes(apiV1, authHandler, authMiddleware)
	users.RegisterRoutes(apiV1, userHandler, authMiddleware)
	members.RegisterRoutes(apiV1, memberHandler, nil)
	workshops.RegisterRoutes(apiV1, workshopHandler, nil)
	applications.RegisterRoutes(apiV1, appHandler, nil)
	plots.RegisterRoutes(apiV1, plotHandler, nil)
	finance.RegisterRoutes(apiV1, financeHandler, nil)
	activity.RegisterRoutes(apiV1, activityHandler, nil)

	return router, db, cfg
}
