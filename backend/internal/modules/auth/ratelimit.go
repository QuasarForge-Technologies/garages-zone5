package auth

import (
	"sync"
	"time"
)

const (
	maxFailedAttempts = 5
	lockoutDuration   = 15 * time.Minute
)

type attemptState struct {
	failures    int
	lockedUntil time.Time
}

// loginLimiter locks an account for a period after repeated failed sign-in attempts.
// State is kept in memory, which is sufficient for a single API instance.
type loginLimiter struct {
	mu       sync.Mutex
	attempts map[string]*attemptState
	now      func() time.Time
}

func newLoginLimiter() *loginLimiter {
	return &loginLimiter{attempts: make(map[string]*attemptState), now: time.Now}
}

// isLocked reports whether the key is currently locked out.
func (l *loginLimiter) isLocked(key string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	st, ok := l.attempts[key]
	return ok && l.now().Before(st.lockedUntil)
}

// recordFailure counts a failed attempt and starts a lockout once the limit is reached.
func (l *loginLimiter) recordFailure(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	st, ok := l.attempts[key]
	if !ok {
		st = &attemptState{}
		l.attempts[key] = st
	}
	if !l.now().Before(st.lockedUntil) && !st.lockedUntil.IsZero() {
		// Previous lockout expired: start counting again.
		st.failures = 0
		st.lockedUntil = time.Time{}
	}
	st.failures++
	if st.failures >= maxFailedAttempts {
		st.lockedUntil = l.now().Add(lockoutDuration)
		st.failures = 0
	}
}

// reset clears the failure history after a successful sign-in.
func (l *loginLimiter) reset(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.attempts, key)
}
