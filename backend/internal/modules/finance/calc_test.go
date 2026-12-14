package finance

import "testing"

func TestBillStatus(t *testing.T) {
	const today = "2026-06-10"
	cases := []struct {
		name            string
		amount, paid    float64
		due, on, expect string
	}{
		{"unpaid, not yet due", 150, 0, "2026-06-30", today, "Pending"},
		{"unpaid, due today is not overdue", 150, 0, today, today, "Pending"},
		{"unpaid, past due", 150, 0, "2026-06-01", today, "Overdue"},
		{"partial, not yet due", 150, 50, "2026-06-30", today, "Partially paid"},
		{"partial, past due is overdue", 150, 50, "2026-06-01", today, "Overdue"},
		{"fully paid, past due is still paid", 150, 150, "2026-06-01", today, "Paid"},
		{"fully paid, not yet due", 150, 150, "2026-06-30", today, "Paid"},
		{"float drift still counts as paid", 0.3, 0.1 + 0.2, "2026-06-30", today, "Paid"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if got := billStatus(c.amount, c.paid, c.due, c.on); got != c.expect {
				t.Fatalf("billStatus(%v, %v, %q) = %q, want %q", c.amount, c.paid, c.due, got, c.expect)
			}
		})
	}
}

func TestRoundMoney(t *testing.T) {
	if got := roundMoney(0.1 + 0.2); got != 0.3 {
		t.Fatalf("roundMoney(0.1+0.2) = %v, want 0.3", got)
	}
}

func TestNewIDUniqueAndPrefixed(t *testing.T) {
	seen := map[string]bool{}
	for i := 0; i < 5000; i++ {
		id := newID("BL")
		if len(id) < 4 || id[:3] != "BL-" {
			t.Fatalf("id %q missing prefix", id)
		}
		if seen[id] {
			t.Fatalf("duplicate id %q after %d generations", id, i)
		}
		seen[id] = true
	}
}
