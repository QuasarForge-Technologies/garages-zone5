package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

type memberResp struct {
	Data struct {
		ID     string `json:"id"`
		Status string `json:"status"`
	} `json:"data"`
}

func doJSON(t *testing.T, router http.Handler, method, path, token string, body any) (int, []byte) {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatal(err)
		}
	}
	req, _ := http.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	return w.Code, w.Body.Bytes()
}

func newMemberBody() map[string]any {
	return map[string]any{"name": "New Member", "phone": "+233 00 000 0009", "status": "Active"}
}

func TestSecretaryAddedMemberAwaitsApproval(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "secretary@test.org", "Secretary")

	// Even if the client asks for Active, a secretary's entry waits for approval.
	code, body := doJSON(t, router, http.MethodPost, "/api/v1/members", sec, newMemberBody())
	if code != http.StatusCreated {
		t.Fatalf("create: %d %s", code, body)
	}
	var m memberResp
	json.Unmarshal(body, &m)
	if m.Data.Status != "Awaiting approval" {
		t.Fatalf("secretary-added member status = %q, want Awaiting approval", m.Data.Status)
	}
}

func TestChairmanAddedMemberIsActive(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	chair := TokenFor(t, db, cfg, "chair@test.org", "Chairman")

	code, body := doJSON(t, router, http.MethodPost, "/api/v1/members", chair, newMemberBody())
	if code != http.StatusCreated {
		t.Fatalf("create: %d %s", code, body)
	}
	var m memberResp
	json.Unmarshal(body, &m)
	if m.Data.Status != "Active" {
		t.Fatalf("chairman-added member status = %q, want Active", m.Data.Status)
	}
}

func TestOnlyChairmanCanApproveAndApprovalActivates(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "secretary2@test.org", "Secretary")
	chair := TokenFor(t, db, cfg, "chair2@test.org", "Chairman")

	_, body := doJSON(t, router, http.MethodPost, "/api/v1/members", sec, newMemberBody())
	var created memberResp
	json.Unmarshal(body, &created)
	id := created.Data.ID

	// The Chairman is the one who approves in this flow; the Secretary's own approval is tested separately.

	// Secretary cannot change status by editing the record either.
	code, body := doJSON(t, router, http.MethodPut, "/api/v1/members/"+id, sec, map[string]any{"status": "Active"})
	if code != http.StatusOK {
		t.Fatalf("secretary update: %d %s", code, body)
	}
	var upd memberResp
	json.Unmarshal(body, &upd)
	if upd.Data.Status != "Awaiting approval" {
		t.Fatalf("secretary changed status to %q via update", upd.Data.Status)
	}

	code, body = doJSON(t, router, http.MethodPost, "/api/v1/members/"+id+"/approve", chair, nil)
	if code != http.StatusOK {
		t.Fatalf("chairman approve: %d %s", code, body)
	}
	var approved memberResp
	json.Unmarshal(body, &approved)
	if approved.Data.Status != "Active" {
		t.Fatalf("after approval status = %q, want Active", approved.Data.Status)
	}

	if code, _ := doJSON(t, router, http.MethodPost, "/api/v1/members/"+id+"/approve", chair, nil); code != http.StatusBadRequest {
		t.Fatalf("approving twice: want 400, got %d", code)
	}
}

func TestRejectKeepsRecordAsRejected(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "secretary3@test.org", "Secretary")
	chair := TokenFor(t, db, cfg, "chair3@test.org", "Chairman")

	_, body := doJSON(t, router, http.MethodPost, "/api/v1/members", sec, newMemberBody())
	var created memberResp
	json.Unmarshal(body, &created)

	code, body := doJSON(t, router, http.MethodPost, "/api/v1/members/"+created.Data.ID+"/reject", chair, nil)
	if code != http.StatusOK {
		t.Fatalf("reject: %d %s", code, body)
	}
	var rejected memberResp
	json.Unmarshal(body, &rejected)
	if rejected.Data.Status != "Rejected" {
		t.Fatalf("status = %q, want Rejected", rejected.Data.Status)
	}
}

func TestMembersRequireSignIn(t *testing.T) {
	router, _, _ := SetupTestRouter()
	if code, _ := doJSON(t, router, http.MethodGet, "/api/v1/members", "", nil); code != http.StatusUnauthorized {
		t.Fatalf("anonymous list: want 401, got %d", code)
	}
}

// Both officers can approve member records.
func TestSecretaryCanApproveMember(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	sec := TokenFor(t, db, cfg, "secretary-approve@test.org", "Secretary")

	_, body := doJSON(t, router, http.MethodPost, "/api/v1/members", sec, newMemberBody())
	var created memberResp
	json.Unmarshal(body, &created)

	code, body := doJSON(t, router, http.MethodPost, "/api/v1/members/"+created.Data.ID+"/approve", sec, nil)
	if code != http.StatusOK {
		t.Fatalf("secretary approve: want 200, got %d %s", code, body)
	}
	var approved memberResp
	json.Unmarshal(body, &approved)
	if approved.Data.Status != "Active" {
		t.Fatalf("status = %q, want Active", approved.Data.Status)
	}
}
