package finance

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"math"
	"strings"
	"time"
)

const dateLayout = "2006-01-02"

// ErrConcurrentUpdate means the bill changed between being read and being updated.
// The payment was not recorded and can safely be retried.
var ErrConcurrentUpdate = errors.New("bill was updated concurrently; retry the payment")

// roundMoney rounds to the nearest pesewa so repeated sums do not drift.
func roundMoney(v float64) float64 {
	return math.Round(v*100) / 100
}

func today() string {
	return time.Now().Format(dateLayout)
}

// billStatus derives a bill's status from its amounts and due date, so Overdue
// applies as soon as the due date passes, not only when a payment is made.
//   - Paid: fully settled
//   - Overdue: past due and not fully settled (takes precedence over partial)
//   - Partially paid: some payment received, not yet due
//   - Pending: nothing received, not yet due
func billStatus(amount, paid float64, due, on string) string {
	amount, paid = roundMoney(amount), roundMoney(paid)
	switch {
	case paid >= amount:
		return "Paid"
	case due != "" && due < on:
		return "Overdue"
	case paid > 0:
		return "Partially paid"
	default:
		return "Pending"
	}
}

// newID returns a random identifier with the given prefix. Clock-based IDs collide
// when many records are created in the same second.
func newID(prefix string) string {
	b := make([]byte, 6)
	if _, err := rand.Read(b); err != nil {
		panic("finance: system random source unavailable: " + err.Error())
	}
	return prefix + "-" + strings.ToUpper(hex.EncodeToString(b))
}
