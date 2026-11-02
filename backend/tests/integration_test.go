package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestAuthLogin(t *testing.T) {
	router, _, _ := SetupTestRouter()

	loginBody := map[string]string{
		"email":    "admin@gnagzone5.org",
		"password": "admin123",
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
	router, _, _ := SetupTestRouter()

	req, _ := http.NewRequest(http.MethodGet, "/api/v1/members", nil)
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
	router, _, _ := SetupTestRouter()

	req, _ := http.NewRequest(http.MethodGet, "/api/v1/plots", nil)
	w := httptest.NewRecorder()

	router.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("Expected status 200, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestGetFinanceSummary(t *testing.T) {
	router, _, _ := SetupTestRouter()

	req, _ := http.NewRequest(http.MethodGet, "/api/v1/finance/summary", nil)
	w := httptest.NewRecorder()

	router.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("Expected status 200, got %d. Body: %s", w.Code, w.Body.String())
	}
}
