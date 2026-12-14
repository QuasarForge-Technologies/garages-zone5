package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

type plotData struct {
	ID            string `json:"id"`
	Status        string `json:"status"`
	MemberID      string `json:"memberId"`
	PendingAction string `json:"pendingAction"`
	RequestedBy   string `json:"requestedBy"`
}

type plotResp struct {
	Data plotData `json:"data"`
}

func getPlot(t *testing.T, router http.Handler, token, id string) plotData {
	t.Helper()
	code, body := doJSON(t, router, http.MethodGet, "/api/v1/plots/"+id, token, nil)
	if code != http.StatusOK {
		t.Fatalf("get plot: %d %s", code, body)
	}
	var p plotResp
	json.Unmarshal(body, &p)
	return p.Data
}

func TestPlotAllocationNeedsChairmanApproval(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "plot-sec@test.org", "Secretary")
	chair := TokenFor(t, db, cfg, "plot-chair@test.org", "Chairman")

	if code, body := doJSON(t, router, http.MethodPost, "/api/v1/plots", sec, map[string]any{"id": "PL-T1", "location": "Test Estate"}); code != http.StatusCreated {
		t.Fatalf("create plot: %d %s", code, body)
	}

	code, body := doJSON(t, router, http.MethodPost, "/api/v1/plots/PL-T1/allocate", sec, map[string]any{"memberId": "MEM-1"})
	if code != http.StatusOK {
		t.Fatalf("secretary allocate: %d %s", code, body)
	}
	p := getPlot(t, router, sec, "PL-T1")
	if p.Status != "Available" || p.PendingAction != "allocate" || p.MemberID != "" {
		t.Fatalf("request should not change the plot yet: status=%s pending=%s member=%q", p.Status, p.PendingAction, p.MemberID)
	}
	if p.RequestedBy == "" {
		t.Fatalf("request should record who asked")
	}

	if code, _ := doJSON(t, router, http.MethodPost, "/api/v1/plots/PL-T1/approve", sec, nil); code != http.StatusForbidden {
		t.Fatalf("secretary approve: want 403, got %d", code)
	}
	if code, _ := doJSON(t, router, http.MethodPost, "/api/v1/plots/PL-T1/allocate", sec, map[string]any{"memberId": "MEM-2"}); code != http.StatusBadRequest {
		t.Fatalf("second request while pending: want 400, got %d", code)
	}

	if code, body := doJSON(t, router, http.MethodPost, "/api/v1/plots/PL-T1/approve", chair, nil); code != http.StatusOK {
		t.Fatalf("chairman approve: %d %s", code, body)
	}
	p = getPlot(t, router, chair, "PL-T1")
	if p.Status != "Allocated" || p.MemberID != "MEM-1" || p.PendingAction != "" {
		t.Fatalf("after approval: status=%s member=%s pending=%q", p.Status, p.MemberID, p.PendingAction)
	}
}

func TestSecretaryCannotForceOwnedStatus(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "plot-sec2@test.org", "Secretary")
	chair := TokenFor(t, db, cfg, "plot-chair2@test.org", "Chairman")

	doJSON(t, router, http.MethodPost, "/api/v1/plots", sec, map[string]any{"id": "PL-T2", "location": "Test Estate"})
	doJSON(t, router, http.MethodPost, "/api/v1/plots/PL-T2/allocate", chair, map[string]any{"memberId": "MEM-9"})

	if code, body := doJSON(t, router, http.MethodPut, "/api/v1/plots/PL-T2", sec, map[string]any{"status": "Owned"}); code != http.StatusOK {
		t.Fatalf("update: %d %s", code, body)
	}
	if p := getPlot(t, router, sec, "PL-T2"); p.Status != "Allocated" {
		t.Fatalf("secretary set status to %s via update", p.Status)
	}
}

func TestPlotRejectClearsRequest(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "plot-sec3@test.org", "Secretary")
	chair := TokenFor(t, db, cfg, "plot-chair3@test.org", "Chairman")

	doJSON(t, router, http.MethodPost, "/api/v1/plots", chair, map[string]any{"id": "PL-T3", "location": "Test Estate"})
	doJSON(t, router, http.MethodPost, "/api/v1/plots/PL-T3/allocate", sec, map[string]any{"memberId": "MEM-3"})

	if code, _ := doJSON(t, router, http.MethodPost, "/api/v1/plots/PL-T3/reject", chair, nil); code != http.StatusOK {
		t.Fatalf("reject: %d", code)
	}
	p := getPlot(t, router, chair, "PL-T3")
	if p.Status != "Available" || p.PendingAction != "" {
		t.Fatalf("after reject: status=%s pending=%q", p.Status, p.PendingAction)
	}
}

func TestChairmanAllocatesDirectly(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	chair := TokenFor(t, db, cfg, "plot-chair4@test.org", "Chairman")
	doJSON(t, router, http.MethodPost, "/api/v1/plots", chair, map[string]any{"id": "PL-T4", "location": "Test Estate"})
	doJSON(t, router, http.MethodPost, "/api/v1/plots/PL-T4/allocate", chair, map[string]any{"memberId": "MEM-4"})
	if p := getPlot(t, router, chair, "PL-T4"); p.Status != "Allocated" {
		t.Fatalf("chairman allocation should apply directly, got %s", p.Status)
	}
}

func TestSimultaneousAllocationsGiveOnePlotToOneMember(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	chair := TokenFor(t, db, cfg, "race-chair@test.org", "Chairman")
	doJSON(t, router, http.MethodPost, "/api/v1/plots", chair, map[string]any{"id": "PL-RACE", "location": "Test Estate"})

	const attempts = 20
	codes := make(chan int, attempts)
	for i := 0; i < attempts; i++ {
		member := "MEM-R" + string(rune('A'+i))
		go func(memberID string) {
			var buf bytes.Buffer
			json.NewEncoder(&buf).Encode(map[string]any{"memberId": memberID})
			req, _ := http.NewRequest(http.MethodPost, "/api/v1/plots/PL-RACE/allocate", &buf)
			req.Header.Set("Content-Type", "application/json")
			req.Header.Set("Authorization", "Bearer "+chair)
			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)
			codes <- w.Code
		}(member)
	}

	wins := 0
	for i := 0; i < attempts; i++ {
		if <-codes == http.StatusOK {
			wins++
		}
	}
	if wins != 1 {
		t.Fatalf("expected exactly one allocation to succeed, got %d", wins)
	}
	p := getPlot(t, router, chair, "PL-RACE")
	if p.Status != "Allocated" || p.MemberID == "" {
		t.Fatalf("plot should be allocated to one member: status=%s member=%q", p.Status, p.MemberID)
	}
}
