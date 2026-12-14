package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestAuthLogin(t *testing.T) {
	router, db, _ := SetupTestRouter()
	if err := CreateTestUser(db, "chair@test.org", "correct-horse-battery", "Admin"); err != nil {
		t.Fatalf("failed to create test user: %v", err)
	}

	loginBody := map[string]string{
		"email":    "chair@test.org",
		"password": "correct-horse-battery",
	}
	bodyBytes, _ := json.Marshal(loginBody)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBuffer(bodyBytes))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	router.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("Expected status 200, got %d. Body: %s", w.Code, w.Body.String())
	}

	var res map[string]interface{}
	if err := json.Unmarshal(w.Body.Bytes(), &res); err != nil {
		t.Fatalf("Failed to parse response JSON: %v", err)
	}

	if res["success"] != true {
		t.Fatalf("Expected success true, got %v", res["success"])
	}

	data := res["data"].(map[string]interface{})
	if data["token"] == nil || data["token"] == "" {
		t.Fatalf("Expected JWT token, got empty")
	}
}

func TestGetMembers(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	token := TokenFor(t, db, cfg, "reader@test.org", "Secretary")

	req, _ := http.NewRequest(http.MethodGet, "/api/v1/members", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()

	router.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("Expected status 200, got %d. Body: %s", w.Code, w.Body.String())
	}

	var res map[string]interface{}
	json.Unmarshal(w.Body.Bytes(), &res)

	if res["success"] != true {
		t.Fatalf("Expected success true, got %v", res["success"])
	}

	data := res["data"].([]interface{})
	if len(data) == 0 {
		t.Fatalf("Expected seeded members in db, got 0")
	}
}

func TestGetPlots(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	token := TokenFor(t, db, cfg, "reader-testgetplots@test.org", "Secretary")

	req, _ := http.NewRequest(http.MethodGet, "/api/v1/plots", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()

	router.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("Expected status 200, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestGetFinanceSummary(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	token := TokenFor(t, db, cfg, "reader-testgetfinancesummary@test.org", "Secretary")

	req, _ := http.NewRequest(http.MethodGet, "/api/v1/finance/summary", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	w := httptest.NewRecorder()

	router.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("Expected status 200, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestAuthRejectsWrongPassword(t *testing.T) {
	router, db, _ := SetupTestRouter()
	if err := CreateTestUser(db, "sec@test.org", "correct-horse-battery", "Admin"); err != nil {
		t.Fatalf("failed to create test user: %v", err)
	}

	body, _ := json.Marshal(map[string]string{"email": "sec@test.org", "password": "wrong-password"})
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBuffer(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Fatalf("Expected 401, got %d", w.Code)
	}
}

func TestAuthLockoutAfterRepeatedFailures(t *testing.T) {
	router, db, _ := SetupTestRouter()
	if err := CreateTestUser(db, "lock@test.org", "correct-horse-battery", "Admin"); err != nil {
		t.Fatalf("failed to create test user: %v", err)
	}

	attempt := func(password string) int {
		body, _ := json.Marshal(map[string]string{"email": "lock@test.org", "password": password})
		req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBuffer(body))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)
		return w.Code
	}

	for i := 0; i < 5; i++ {
		attempt("wrong-password")
	}
	// Even the correct password is refused while the account is locked.
	if code := attempt("correct-horse-battery"); code != http.StatusTooManyRequests {
		t.Fatalf("Expected 429 while locked, got %d", code)
	}
}

func TestRegisterEndpointRemoved(t *testing.T) {
	router, _, _ := SetupTestRouter()
	body := []byte(`{"name":"Eve","email":"eve@test.org","password":"whatever123","role":"Admin"}`)
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/register", bytes.NewBuffer(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusNotFound {
		t.Fatalf("Expected 404 for removed register endpoint, got %d", w.Code)
	}
}
