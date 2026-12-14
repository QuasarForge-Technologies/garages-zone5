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
	"garages-zone5-backend/internal/platform/utils"
	"testing"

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
	router.Use(activity.AuditMiddleware(activityRepo))

	apiV1 := router.Group("/api/v1")
	authMiddleware := middleware.AuthMiddleware(cfg)

	auth.RegisterRoutes(apiV1, authHandler, authMiddleware)
	users.RegisterRoutes(apiV1, userHandler, authMiddleware)
	members.RegisterRoutes(apiV1, memberHandler, authMiddleware)
	workshops.RegisterRoutes(apiV1, workshopHandler, authMiddleware)
	applications.RegisterRoutes(apiV1, appHandler, authMiddleware)
	plots.RegisterRoutes(apiV1, plotHandler, authMiddleware)
	finance.RegisterRoutes(apiV1, financeHandler, authMiddleware)
	activity.RegisterRoutes(apiV1, activityHandler, authMiddleware)

	return router, db, cfg
}

// CreateTestUser inserts an active account with the given credentials.
func CreateTestUser(db *gorm.DB, email, password, role string) error {
	hash, err := utils.HashPassword(password)
	if err != nil {
		return err
	}
	return db.Create(&users.User{
		Name:         "Test User",
		Email:        email,
		PasswordHash: hash,
		Role:         role,
		Status:       "Active",
	}).Error
}

// TokenFor creates an active account with the given role and returns a signed JWT for it.
func TokenFor(t *testing.T, db *gorm.DB, cfg *config.Config, email, role string) string {
	t.Helper()
	if err := CreateTestUser(db, email, "correct-horse-battery", role); err != nil {
		t.Fatalf("create user %s: %v", email, err)
	}
	var u users.User
	if err := db.First(&u, "email = ?", email).Error; err != nil {
		t.Fatalf("load user %s: %v", email, err)
	}
	token, err := utils.GenerateJWT(u.ID, u.Email, u.Role, u.Name, cfg.JWTSecret, cfg.JWTExpirationHours)
	if err != nil {
		t.Fatalf("token: %v", err)
	}
	return token
}
