package tests

import (
	"encoding/json"
	"net/http"
	"testing"
)

// A member's payment is applied to the cumulative balance: oldest bill first, then the next.
func TestMemberPaymentSpreadsAcrossBillsOldestFirst(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	chair := TokenFor(t, db, cfg, "cum-chair@test.org", "Chairman")

	m := addMember(t, router, chair)
	memberID := m.Data.ID

	billIDs := []string{}
	for _, b := range []map[string]any{
		{"memberId": memberID, "memberName": "Cumulative Test", "description": "Old dues", "amount": 100.0, "due": "2026-06-30"},
		{"memberId": memberID, "memberName": "Cumulative Test", "description": "New levy", "amount": 50.0, "due": "2026-12-31"},
	} {
		code, body := doJSON(t, router, http.MethodPost, "/api/v1/finance/bills", chair, b)
		if code != http.StatusCreated {
			t.Fatalf("create bill: %d %s", code, body)
		}
		var resp struct {
			Data struct {
				ID string `json:"id"`
			} `json:"data"`
		}
		json.Unmarshal(body, &resp)
		billIDs = append(billIDs, resp.Data.ID)
	}

	// Pay 120: 100 clears the first bill, 20 goes onto the second.
	code, body := doJSON(t, router, http.MethodPost, "/api/v1/finance/payments/member", chair, map[string]any{
		"memberId": memberID, "amount": 120.0, "method": "Cash",
	})
	if code != http.StatusCreated {
		t.Fatalf("member payment: %d %s", code, body)
	}
	var res struct {
		Data struct {
			Payments []struct {
				BillID      string   `json:"billId"`
				Amount      float64  `json:"amount"`
				TotalBilled *float64 `json:"totalBilled"`
				TotalPaid   *float64 `json:"totalPaid"`
				BalanceLeft *float64 `json:"balanceLeft"`
			} `json:"payments"`
			Outstanding float64 `json:"outstanding"`
		} `json:"data"`
	}
	json.Unmarshal(body, &res)

	if len(res.Data.Payments) != 2 {
		t.Fatalf("want 2 payments (one per bill), got %d", len(res.Data.Payments))
	}
	if res.Data.Payments[0].BillID != billIDs[0] || res.Data.Payments[0].Amount != 100 {
		t.Fatalf("first payment should clear the oldest bill with 100, got %+v", res.Data.Payments[0])
	}
	if res.Data.Payments[1].BillID != billIDs[1] || res.Data.Payments[1].Amount != 20 {
		t.Fatalf("second payment should put 20 on the newer bill, got %+v", res.Data.Payments[1])
	}
	// The receipt totals are frozen at payment time: 150 billed, 120 paid, 30 left.
	for i, p := range res.Data.Payments {
		if p.TotalBilled == nil || *p.TotalBilled != 150 || p.TotalPaid == nil || *p.TotalPaid != 120 || p.BalanceLeft == nil || *p.BalanceLeft != 30 {
			t.Fatalf("payment %d snapshot wrong: billed=%v paid=%v left=%v", i, p.TotalBilled, p.TotalPaid, p.BalanceLeft)
		}
	}
	if res.Data.Outstanding != 30 {
		t.Fatalf("outstanding = %v, want 30", res.Data.Outstanding)
	}

	// Paying more than the cumulative balance is refused.
	if code, _ := doJSON(t, router, http.MethodPost, "/api/v1/finance/payments/member", chair, map[string]any{
		"memberId": memberID, "amount": 31.0, "method": "Cash",
	}); code != http.StatusBadRequest {
		t.Fatalf("overpayment: want 400, got %d", code)
	}
}

// A bill can be raised for a name alone; it is paid by bill ID, never through a member balance.
func TestBillWithoutMemberIsPaidByBillOnly(t *testing.T) {
	router, db, cfg := SetupTestRouter()
	chair := TokenFor(t, db, cfg, "nomember-chair@test.org", "Chairman")

	code, body := doJSON(t, router, http.MethodPost, "/api/v1/finance/bills", chair, map[string]any{
		"memberName": "Kwesi Walk-in", "description": "Stall levy", "amount": 40.0, "due": "2026-12-31",
	})
	if code != http.StatusCreated {
		t.Fatalf("create bill without member: %d %s", code, body)
	}
	var resp struct {
		Data struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	json.Unmarshal(body, &resp)

	// Member-level payment needs a registered member.
	if code, _ := doJSON(t, router, http.MethodPost, "/api/v1/finance/payments/member", chair, map[string]any{
		"memberId": "", "amount": 10.0, "method": "Cash",
	}); code != http.StatusBadRequest {
		t.Fatalf("member payment without member: want 400, got %d", code)
	}

	// Bill-level payment works.
	if code, body := doJSON(t, router, http.MethodPost, "/api/v1/finance/payments", chair, map[string]any{
		"billId": resp.Data.ID, "amount": 40.0, "method": "Cash",
	}); code != http.StatusCreated {
		t.Fatalf("bill payment: %d %s", code, body)
	}
}
