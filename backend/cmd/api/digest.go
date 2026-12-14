package main

import (
	"context"
	"log"
	"time"

	"garages-zone5-backend/internal/config"
	"garages-zone5-backend/internal/modules/members"
	"garages-zone5-backend/internal/platform/mailer"
)

const digestHour = 8 // local time; the digest goes out once a day after this hour

// startApprovalDigest emails the Chairman each morning with the members still waiting
// for approval. It does nothing when CHAIRMAN_EMAIL is not set.
func startApprovalDigest(cfg *config.Config, memberService members.Service, m mailer.Mailer) {
	if cfg.ChairmanEmail == "" {
		log.Println("[Digest] CHAIRMAN_EMAIL not set; approval digest disabled")
		return
	}
	go func() {
		ctx := context.Background()
		ticker := time.NewTicker(time.Hour)
		defer ticker.Stop()
		lastSent := ""
		for range ticker.C {
			now := time.Now()
			today := now.Format("2006-01-02")
			if now.Hour() < digestHour || lastSent == today {
				continue
			}
			all, err := memberService.GetAll(ctx)
			if err != nil {
				log.Printf("[Digest] could not load members: %v", err)
				continue
			}
			var items []mailer.DigestItem
			for _, member := range all {
				if member.Status != members.StatusAwaitingApproval {
					continue
				}
				waiting := 0
				if joined, err := time.ParseInLocation("2006-01-02", member.CreatedAt, now.Location()); err == nil {
					waiting = int(now.Sub(joined).Hours() / 24)
				}
				items = append(items, mailer.DigestItem{
					MemberNo:    member.MemberNo,
					Name:        member.Name,
					Phone:       member.Phone,
					DaysWaiting: waiting,
				})
			}
			if len(items) == 0 {
				lastSent = today
				continue
			}
			if err := m.SendApprovalDigest(ctx, cfg.ChairmanEmail, items); err != nil {
				log.Printf("[Digest] failed to send to %s: %v", cfg.ChairmanEmail, err)
				continue
			}
			lastSent = today
			log.Printf("[Digest] sent %d pending approval(s) to the Chairman", len(items))
		}
	}()
}
