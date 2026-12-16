package tests

import (
	"encoding/json"
	"net/http"
	"testing"
)

type appResp struct {
	Data struct {
		ID         string `json:"id"`
		Status     string `json:"status"`
		ReviewNote string `json:"reviewNote"`
		CreatedAt  string `json:"createdAt"`
	} `json:"data"`
}

func addMember(t *testing.T, router http.Handler, token string) appResp {
	t.Helper()
	code, body := doJSON(t, router, http.MethodPost, "/api/v1/members", token, newMemberBody())
	if code != http.StatusCreated {
		t.Fatalf("add member: %d %s", code, body)
	}
	var r appResp
	json.Unmarshal(body, &r)
	return r
}

func TestChairmanReturnsMemberThenSecretaryResubmits(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "ret-sec@test.org", "Secretary")
	chair := TokenFor(t, db, cfg, "ret-chair@test.org", "Chairman")
	m := addMember(t, router, sec)

	// Both officers can return a record; checked on a separate member so the flow below stays intact.
	other := addMember(t, router, sec)
	if code, _ := doJSON(t, router, http.MethodPost, "/api/v1/members/"+other.Data.ID+"/return", sec, map[string]any{"note": "phone number is wrong"}); code != http.StatusOK {
		t.Fatalf("secretary return: want 200, got %d", code)
	}
	if code, _ := doJSON(t, router, http.MethodPost, "/api/v1/members/"+m.Data.ID+"/return", chair, map[string]any{"note": "x"}); code != http.StatusBadRequest {
		t.Fatalf("note too short should be rejected, got %d", code)
	}

	code, body := doJSON(t, router, http.MethodPost, "/api/v1/members/"+m.Data.ID+"/return", chair, map[string]any{"note": "phone number is wrong"})
	if code != http.StatusOK {
		t.Fatalf("return: %d %s", code, body)
	}
	var returned appResp
	json.Unmarshal(body, &returned)
	if returned.Data.Status != "Correction requested" || returned.Data.ReviewNote != "phone number is wrong" {
		t.Fatalf("after return: status=%q note=%q", returned.Data.Status, returned.Data.ReviewNote)
	}

	code, body = doJSON(t, router, http.MethodPost, "/api/v1/members/"+m.Data.ID+"/resubmit", sec, nil)
	if code != http.StatusOK {
		t.Fatalf("resubmit: %d %s", code, body)
	}
	var resubmitted appResp
	json.Unmarshal(body, &resubmitted)
	if resubmitted.Data.Status != "Awaiting approval" || resubmitted.Data.ReviewNote != "" {
		t.Fatalf("after resubmit: status=%q note=%q", resubmitted.Data.Status, resubmitted.Data.ReviewNote)
	}

	if code, _ := doJSON(t, router, http.MethodPost, "/api/v1/members/"+m.Data.ID+"/resubmit", sec, nil); code != http.StatusBadRequest {
		t.Fatalf("resubmitting a non-returned member: want 400, got %d", code)
	}
}

func TestOnlyChairmanCanDeleteMembers(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "del-sec@test.org", "Secretary")
	chair := TokenFor(t, db, cfg, "del-chair@test.org", "Chairman")
	m := addMember(t, router, sec)

	if code, _ := doJSON(t, router, http.MethodDelete, "/api/v1/members/"+m.Data.ID, sec, nil); code != http.StatusForbidden {
		t.Fatalf("secretary delete: want 403, got %d", code)
	}
	if code, _ := doJSON(t, router, http.MethodDelete, "/api/v1/members/"+m.Data.ID, chair, nil); code != http.StatusOK {
		t.Fatalf("chairman delete: want 200, got %d", code)
	}
}

func TestBothOfficersDecideApplications(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "app-sec@test.org", "Secretary")
	chair := TokenFor(t, db, cfg, "app-chair@test.org", "Chairman")

	code, body := doJSON(t, router, http.MethodPost, "/api/v1/applications", "", map[string]any{
		"applicant": "Applicant One", "phone": "+233 00 000 0011", "workshopId": "",
	})
	if code != http.StatusCreated {
		t.Fatalf("public application: %d %s", code, body)
	}
	var app struct {
		Data struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	json.Unmarshal(body, &app)

	review := map[string]any{"status": "Approved", "reason": ""}
	if code, body := doJSON(t, router, http.MethodPut, "/api/v1/applications/"+app.Data.ID+"/review", sec, review); code != http.StatusOK {
		t.Fatalf("secretary review: want 200, got %d %s", code, body)
	}
	// Re-reviewing as the Chairman still works on the same application.
	if code, body := doJSON(t, router, http.MethodPut, "/api/v1/applications/"+app.Data.ID+"/review", chair, review); code != http.StatusOK {
		t.Fatalf("chairman review: %d %s", code, body)
	}
}

func TestChangesAreAuditedWithActor(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "audit-sec@test.org", "Secretary")
	m := addMember(t, router, sec)

	var count int64
	db.Raw("SELECT COUNT(*) FROM activities WHERE label = ? AND actor = ?", "Member added", "Test User (Secretary)").Scan(&count)
	if count == 0 {
		t.Fatalf("member creation by the secretary was not recorded with the actor (member %s)", m.Data.ID)
	}
}
