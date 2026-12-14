package activity

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// auditLabels names the changes that are recorded, keyed by "METHOD route template".
var auditLabels = map[string]string{
	"POST /api/v1/members":                "Member added",
	"PUT /api/v1/members/:id":             "Member record changed",
	"DELETE /api/v1/members/:id":          "Member deleted",
	"POST /api/v1/members/:id/approve":    "Member approved",
	"POST /api/v1/members/:id/reject":     "Member rejected",
	"POST /api/v1/members/:id/return":     "Member returned for correction",
	"POST /api/v1/members/:id/resubmit":   "Member resubmitted for approval",
	"POST /api/v1/applications":           "Membership application submitted",
	"PUT /api/v1/applications/:id/review": "Application decision recorded",
	"DELETE /api/v1/applications/:id":     "Application deleted",
	"POST /api/v1/workshops":              "Workshop added",
	"PUT /api/v1/workshops/:id":           "Workshop changed",
	"DELETE /api/v1/workshops/:id":        "Workshop deleted",
	"POST /api/v1/plots":                  "Plot added",
	"PUT /api/v1/plots/:id":               "Plot changed",
	"POST /api/v1/plots/:id/allocate":     "Plot allocation requested or made",
	"POST /api/v1/plots/:id/mark-owned":   "Plot owned status requested or made",
	"POST /api/v1/plots/:id/approve":      "Plot request approved",
	"POST /api/v1/plots/:id/reject":       "Plot request rejected",
	"DELETE /api/v1/plots/:id":            "Plot deleted",
	"POST /api/v1/finance/bills":          "Bill created",
	"POST /api/v1/finance/bills/batch":    "Bills created in batch",
	"DELETE /api/v1/finance/bills/:id":    "Bill deleted",
	"POST /api/v1/finance/payments":       "Payment recorded",
	"POST /api/v1/users":                  "Account created",
	"PUT /api/v1/users/:id":               "Account changed",
	"DELETE /api/v1/users/:id":            "Account deleted",
}

// AuditMiddleware records every successful change (create, update, delete, decision) with
// the signed-in user who made it, so the activity log shows who did what.
// It must be registered globally: it reads the identity that the auth middleware sets.
func AuditMiddleware(repo Repository) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()

		method := c.Request.Method
		if method == http.MethodGet || method == http.MethodOptions || method == http.MethodHead {
			return
		}
		if c.Writer.Status() >= http.StatusMultipleChoices {
			return
		}
		route := c.FullPath()
		if route == "" || route == "/api/v1/auth/login" || route == "/api/v1/activity" {
			return
		}

		label, ok := auditLabels[method+" "+route]
		if !ok {
			label = "Record changed"
		}

		actor := "Public visitor"
		if name := c.GetString("name"); name != "" {
			actor = fmt.Sprintf("%s (%s)", name, c.GetString("role"))
		}

		target := c.Param("id")
		if target == "" {
			target = c.Request.URL.Path
		}

		entry := &Activity{
			ID:          newActivityID(),
			Label:       label,
			Description: fmt.Sprintf("%s · %s", target, strings.TrimSpace("by "+actor)),
			Actor:       actor,
			Date:        time.Now().Format("2006-01-02"),
		}
		if err := repo.Create(c.Request.Context(), entry); err != nil {
			log.Printf("[Audit] could not record %q by %s: %v", label, actor, err)
		}
	}
}

func newActivityID() string {
	b := make([]byte, 6)
	if _, err := rand.Read(b); err != nil {
		panic("activity: system random source unavailable: " + err.Error())
	}
	return "ACT-" + strings.ToUpper(hex.EncodeToString(b))
}
