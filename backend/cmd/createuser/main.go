// Command createuser provisions or updates a workspace sign-in account.
//
// Public sign-up is disabled, so accounts are created here by an operator.
//
//	go run ./cmd/createuser -name "Chairman Name" -email chair@example.org -role Admin -generate
//	printf '%s' "$PASSWORD" | go run ./cmd/createuser -name "..." -email ... -role Admin
//
// -generate prints a random password once; store it in a password manager.
// -remove-demo deletes the seeded demo accounts (admin@gnagzone5.org, executive@gnagzone5.org).
package main

import (
	"bufio"
	"crypto/rand"
	"encoding/base64"
	"flag"
	"fmt"
	"log"
	"os"
	"strings"

	"garages-zone5-backend/internal/config"
	"garages-zone5-backend/internal/database"
	"garages-zone5-backend/internal/modules/users"
	"garages-zone5-backend/internal/platform/utils"
)

var validRoles = map[string]bool{"Admin": true, "Chairman": true, "Secretary": true, "Executive": true, "Staff": true, "Member": true}

var demoEmails = []string{"admin@gnagzone5.org", "executive@gnagzone5.org"}

const minPasswordLength = 12

func main() {
	name := flag.String("name", "", "full name of the account holder")
	email := flag.String("email", "", "sign-in email address")
	role := flag.String("role", "Admin", "role: Chairman, Secretary, Admin, Executive, Staff or Member")
	generate := flag.Bool("generate", false, "generate a random password and print it once")
	removeDemo := flag.Bool("remove-demo", false, "delete the seeded demo accounts")
	flag.Parse()

	cfg := config.LoadConfig()
	db, err := database.Connect(cfg)
	if err != nil {
		log.Fatalf("database connection failed: %v", err)
	}

	if *removeDemo {
		res := db.Where("LOWER(email) IN ?", demoEmails).Delete(&users.User{})
		if res.Error != nil {
			log.Fatalf("failed to remove demo accounts: %v", res.Error)
		}
		fmt.Printf("Removed %d demo account(s).\n", res.RowsAffected)
	}

	if *name == "" && *email == "" {
		return // only cleanup was requested
	}

	*email = strings.ToLower(strings.TrimSpace(*email))
	*name = strings.TrimSpace(*name)
	if len(*name) < 2 || *email == "" {
		log.Fatal("-name (at least 2 characters) and -email are required")
	}
	if !validRoles[*role] {
		log.Fatalf("invalid -role %q: use Admin, Executive, Staff or Member", *role)
	}

	var password string
	if *generate {
		password = randomPassword()
	} else {
		reader := bufio.NewReader(os.Stdin)
		line, _ := reader.ReadString('\n')
		password = strings.TrimRight(line, "\r\n")
	}
	if len(password) < minPasswordLength {
		log.Fatalf("password must be at least %d characters (pass -generate or pipe one via stdin)", minPasswordLength)
	}

	hash, err := utils.HashPassword(password)
	if err != nil {
		log.Fatalf("failed to hash password: %v", err)
	}

	var user users.User
	err = db.Where("LOWER(email) = ?", *email).First(&user).Error
	switch {
	case err == nil:
		user.Name = *name
		user.Role = *role
		user.Status = "Active"
		user.PasswordHash = hash
		if err := db.Save(&user).Error; err != nil {
			log.Fatalf("failed to update account: %v", err)
		}
		fmt.Printf("Updated account %s (%s).\n", user.Email, user.Role)
	default:
		user = users.User{Name: *name, Email: *email, Role: *role, Status: "Active", PasswordHash: hash}
		if err := db.Create(&user).Error; err != nil {
			log.Fatalf("failed to create account: %v", err)
		}
		fmt.Printf("Created account %s (%s).\n", user.Email, user.Role)
	}

	if *generate {
		fmt.Printf("Temporary password (shown once): %s\n", password)
	}
}

func randomPassword() string {
	buf := make([]byte, 18)
	if _, err := rand.Read(buf); err != nil {
		log.Fatalf("failed to generate password: %v", err)
	}
	return base64.RawURLEncoding.EncodeToString(buf)
}
