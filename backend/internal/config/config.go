package config

import (
	"log"
	"os"
	"strconv"
	"strings"

	"github.com/joho/godotenv"
)

type Config struct {
	Port               string
	Env                string
	DBDriver           string
	DBName             string
	DBHost             string
	DBPort             string
	DBUser             string
	DBPassword         string
	DBSSLMode          string
	JWTSecret          string
	JWTExpirationHours int
	AllowedOrigins     []string
	ResendAPIKey       string
	EmailFrom          string
	ResendOverrideTo   string
	ChairmanEmail      string
}

func LoadConfig() *Config {
	// Load .env if present
	if err := godotenv.Load(); err != nil {
		log.Println("Note: .env file not found or could not be loaded, using environment variables and defaults")
	}

	expHours, err := strconv.Atoi(getEnv("JWT_EXPIRATION_HOURS", "24"))
	if err != nil || expHours <= 0 {
		expHours = 24
	}

	rawOrigins := getEnv("CORS_ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://localhost:4173")
	origins := strings.Split(rawOrigins, ",")
	for i := range origins {
		origins[i] = strings.TrimSpace(origins[i])
	}

	env := getEnv("APP_ENV", "development")
	jwtSecret := getEnv("JWT_SECRET", "")
	if jwtSecret == "" {
		if env == "production" {
			log.Fatal("Fatal: JWT_SECRET must be set when APP_ENV=production")
		}
		// Development-only fallback so local runs work without a .env file.
		jwtSecret = "dev-only-insecure-jwt-secret"
	}

	return &Config{
		Port:               getEnv("PORT", "8080"),
		Env:                env,
		DBDriver:           getEnv("DB_DRIVER", "sqlite"),
		DBName:             getEnv("DB_NAME", "garages.db"),
		DBHost:             getEnv("DB_HOST", "localhost"),
		DBPort:             getEnv("DB_PORT", "5432"),
		DBUser:             getEnv("DB_USER", "postgres"),
		DBPassword:         getEnv("DB_PASSWORD", "postgres"),
		DBSSLMode:          getEnv("DB_SSLMODE", "disable"),
		JWTSecret:          jwtSecret,
		JWTExpirationHours: expHours,
		AllowedOrigins:     origins,
		ResendAPIKey:       getEnv("RESEND_API_KEY", ""),
		EmailFrom:          getEnv("EMAIL_FROM", "onboarding@resend.dev"),
		ResendOverrideTo:   getEnv("RESEND_OVERRIDE_TO", "daudalaramadan@gmail.com"),
		ChairmanEmail:      getEnv("CHAIRMAN_EMAIL", ""),
	}
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
