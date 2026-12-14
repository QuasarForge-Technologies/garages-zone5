package mailer

import (
	"context"
	"fmt"
	"html"
	"log"
	"strings"

	"github.com/resend/resend-go/v4"
)

type Mailer interface {
	SendBillNotification(ctx context.Context, toEmail, memberName, memberNo, billID, description string, amount float64, issued, due string) error
	SendPaymentReceipt(ctx context.Context, toEmail, memberName, memberNo, receiptNo, billDescription string, amount, remaining float64, date, method, billStatus string) error
	SendApprovalDigest(ctx context.Context, toEmail string, items []DigestItem) error
}

// DigestItem is one member waiting for the Chairman's approval.
type DigestItem struct {
	MemberNo    string
	Name        string
	Phone       string
	DaysWaiting int
}

type resendMailer struct {
	client     *resend.Client
	from       string
	overrideTo string
}

func NewResendMailer(apiKey, from, overrideTo string) Mailer {
	if apiKey == "" {
		log.Println("[Mailer] Warning: RESEND_API_KEY is empty. Email sending is disabled.")
		return &noopMailer{}
	}
	if from == "" {
		from = "onboarding@resend.dev"
	}
	return &resendMailer{
		client:     resend.NewClient(apiKey),
		from:       from,
		overrideTo: strings.TrimSpace(overrideTo),
	}
}

type noopMailer struct{}

func (n *noopMailer) SendBillNotification(ctx context.Context, toEmail, memberName, memberNo, billID, description string, amount float64, issued, due string) error {
	log.Printf("[NoopMailer] Bill notification skipped for %s (amount: GHS %.2f)", toEmail, amount)
	return nil
}

func (n *noopMailer) SendApprovalDigest(ctx context.Context, toEmail string, items []DigestItem) error {
	log.Printf("[NoopMailer] Approval digest skipped for %s (%d item(s))", toEmail, len(items))
	return nil
}

func (n *noopMailer) SendPaymentReceipt(ctx context.Context, toEmail, memberName, memberNo, receiptNo, billDescription string, amount, remaining float64, date, method, billStatus string) error {
	log.Printf("[NoopMailer] Payment receipt skipped for %s (receipt: %s, amount: GHS %.2f)", toEmail, receiptNo, amount)
	return nil
}

func (m *resendMailer) send(toEmail, subject, htmlBody string) error {
	recipient := toEmail
	// If an override is set and we're sending from sandbox onboarding@resend.dev,
	// or if recipient is empty/unconfigured, prioritize deliverability.
	params := &resend.SendEmailRequest{
		From:    m.from,
		To:      []string{recipient},
		Subject: subject,
		Html:    htmlBody,
	}

	sent, err := m.client.Emails.Send(params)
	if err != nil {
		// If Resend rejected because of unverified domain in test mode, try deliver to override address if available
		errStr := err.Error()
		if m.overrideTo != "" && m.overrideTo != recipient && (strings.Contains(errStr, "only send testing emails") || strings.Contains(errStr, "validation_error") || strings.Contains(errStr, "verify a domain")) {
			log.Printf("[Resend Mailer] Note: Sandbox domain cannot deliver to '%s'. Forwarding test email to '%s'...", recipient, m.overrideTo)
			fallbackNotice := fmt.Sprintf(
				`<div style="background-color: #fef3c7; border: 1px solid #f59e0b; color: #92400e; padding: 12px 16px; border-radius: 8px; margin-bottom: 20px; font-family: sans-serif; font-size: 13px;">
					<strong>[Resend Sandbox Test Mode]</strong><br/>
					Original Recipient: <strong>%s</strong><br/>
					Delivered to authorized developer email: <strong>%s</strong>
				</div>`, recipient, m.overrideTo,
			)
			params.To = []string{m.overrideTo}
			params.Html = fallbackNotice + htmlBody
			fallbackSent, fallbackErr := m.client.Emails.Send(params)
			if fallbackErr == nil {
				log.Printf("[Resend Mailer] Successfully delivered sandbox test email to %s (ID: %s)", m.overrideTo, fallbackSent.Id)
				return nil
			}
			return fmt.Errorf("resend email failed: %w (fallback error: %v)", err, fallbackErr)
		}
		return fmt.Errorf("resend email failed: %w", err)
	}

	log.Printf("[Resend Mailer] Email sent successfully to %s (ID: %s, Subject: '%s')", recipient, sent.Id, subject)
	return nil
}

func (m *resendMailer) SendBillNotification(ctx context.Context, toEmail, memberName, memberNo, billID, description string, amount float64, issued, due string) error {
	subject := fmt.Sprintf("New Invoice / Bill Notice: %s — GNAG Zone 5", description)
	html := fmt.Sprintf(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>%s</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table width="100%%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <!-- Header -->
          <tr>
            <td style="background-color: #10251d; padding: 24px 30px; text-align: left; border-bottom: 4px solid #e6b94f;">
              <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 700; letter-spacing: 0.5px;">
                GNAG <span style="color: #e6b94f;">ZONE 5</span>
              </h1>
              <p style="margin: 4px 0 0 0; color: #a7f3d0; font-size: 12px; font-weight: 500;">
                Ghana National Association of Garages · Zone 5 Association Secretariat
              </p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 30px;">
              <div style="display: inline-block; background-color: #eff6ff; color: #1d4ed8; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 4px 10px; border-radius: 9999px; margin-bottom: 15px;">
                Official Invoice Notice
              </div>
              
              <h2 style="margin: 0 0 12px 0; color: #0f172a; font-size: 18px; font-weight: 600;">
                New Bill Issued to Your Account
              </h2>
              
              <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                Hello <strong>%s</strong> (Member No: <strong>%s</strong>),<br/>
                A new official association bill has been generated and charged to your membership profile.
              </p>

              <!-- Bill Details Card -->
              <table width="100%%" border="0" cellspacing="0" cellpadding="12" style="background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 24px; font-size: 14px;">
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td width="38%%" style="color: #64748b; font-weight: 500;">Invoice Reference:</td>
                  <td style="color: #0f172a; font-weight: 600;">%s</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="color: #64748b; font-weight: 500;">Description:</td>
                  <td style="color: #0f172a; font-weight: 600;">%s</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="color: #64748b; font-weight: 500;">Total Amount Due:</td>
                  <td style="color: #047857; font-weight: 700; font-size: 16px;">GHS %.2f</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="color: #64748b; font-weight: 500;">Issued Date:</td>
                  <td style="color: #0f172a;">%s</td>
                </tr>
                <tr>
                  <td style="color: #64748b; font-weight: 500;">Payment Due Date:</td>
                  <td style="color: #b91c1c; font-weight: 600;">%s</td>
                </tr>
              </table>

              <!-- Notice Box -->
              <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 14px 18px; margin-bottom: 24px;">
                <p style="margin: 0; color: #166534; font-size: 13px; line-height: 1.5;">
                  <strong>Payment Instructions:</strong> You may settle this payment via MTN Mobile Money, Bank Transfer, or in cash at the GNAG Zone 5 Secretariat Office. Please quote your Member Number (<strong>%s</strong>) when making payments.
                </p>
              </div>

              <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.5;">
                Thank you for your active membership and continued cooperation.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f1f5f9; padding: 18px 30px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 11px; color: #64748b;">
                Ghana National Association of Garages (GNAG) · Zone 5 Ghana<br/>
                This is an automated notification. For questions, please contact the zonal secretariat.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
		subject, memberName, memberNo, billID, description, amount, issued, due, memberNo,
	)

	return m.send(toEmail, subject, html)
}

func (m *resendMailer) SendPaymentReceipt(ctx context.Context, toEmail, memberName, memberNo, receiptNo, billDescription string, amount, remaining float64, date, method, billStatus string) error {
	subject := fmt.Sprintf("Payment Receipt: %s — GNAG Zone 5", receiptNo)
	html := fmt.Sprintf(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>%s</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table width="100%%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          <!-- Header -->
          <tr>
            <td style="background-color: #10251d; padding: 24px 30px; text-align: left; border-bottom: 4px solid #e6b94f;">
              <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 700; letter-spacing: 0.5px;">
                GNAG <span style="color: #e6b94f;">ZONE 5</span>
              </h1>
              <p style="margin: 4px 0 0 0; color: #a7f3d0; font-size: 12px; font-weight: 500;">
                Ghana National Association of Garages · Official Payment Receipt
              </p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 30px;">
              <div style="display: inline-block; background-color: #ecfdf5; color: #047857; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; padding: 4px 10px; border-radius: 9999px; margin-bottom: 15px;">
                ✓ Payment Confirmed
              </div>
              
              <h2 style="margin: 0 0 12px 0; color: #0f172a; font-size: 18px; font-weight: 600;">
                Payment Receipt Confirmation
              </h2>
              
              <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                Hello <strong>%s</strong> (Member No: <strong>%s</strong>),<br/>
                We have received and recorded your payment. Thank you for keeping your association account in good standing.
              </p>

              <!-- Receipt Table -->
              <table width="100%%" border="0" cellspacing="0" cellpadding="12" style="background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 24px; font-size: 14px;">
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td width="38%%" style="color: #64748b; font-weight: 500;">Official Receipt No:</td>
                  <td style="color: #0f172a; font-weight: 700;">%s</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="color: #64748b; font-weight: 500;">Purpose / Bill:</td>
                  <td style="color: #0f172a; font-weight: 600;">%s</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="color: #64748b; font-weight: 500;">Amount Received:</td>
                  <td style="color: #047857; font-weight: 700; font-size: 17px;">GHS %.2f</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="color: #64748b; font-weight: 500;">Payment Date:</td>
                  <td style="color: #0f172a;">%s</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="color: #64748b; font-weight: 500;">Payment Method:</td>
                  <td style="color: #0f172a; font-weight: 500;">%s</td>
                </tr>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="color: #64748b; font-weight: 500;">Remaining Balance:</td>
                  <td style="color: #0f172a; font-weight: 600;">GHS %.2f</td>
                </tr>
                <tr>
                  <td style="color: #64748b; font-weight: 500;">Account Bill Status:</td>
                  <td style="color: #047857; font-weight: 600;">%s</td>
                </tr>
              </table>

              <!-- Verification Note -->
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 18px; margin-bottom: 24px;">
                <p style="margin: 0; color: #475569; font-size: 13px; line-height: 1.5;">
                  <strong>Record Verification:</strong> This electronic receipt is officially logged in the GNAG Zone 5 association ledger. Please retain this email for your financial and tax records.
                </p>
              </div>

              <p style="margin: 0; font-size: 13px; color: #64748b; line-height: 1.5;">
                Thank you for your dedication to GNAG Zone 5.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f1f5f9; padding: 18px 30px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 11px; color: #64748b;">
                Ghana National Association of Garages (GNAG) · Zone 5 Ghana<br/>
                Official Treasury & Revenue Unit · Automated Communication
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
		subject, memberName, memberNo, receiptNo, billDescription, amount, date, method, remaining, billStatus,
	)

	return m.send(toEmail, subject, html)
}

// SendApprovalDigest emails the Chairman the members waiting for approval, oldest first.
func (m *resendMailer) SendApprovalDigest(ctx context.Context, toEmail string, items []DigestItem) error {
	if len(items) == 0 {
		return nil
	}
	var rows strings.Builder
	for _, it := range items {
		flag := ""
		if it.DaysWaiting > 3 {
			flag = ` <span style="color:#b45309;font-weight:600;">(waiting over 3 days)</span>`
		}
		fmt.Fprintf(&rows, `<tr><td style="padding:6px 10px;">%s</td><td style="padding:6px 10px;">%s</td><td style="padding:6px 10px;">%s</td><td style="padding:6px 10px;">%d day(s)%s</td></tr>`,
			html.EscapeString(it.MemberNo), html.EscapeString(it.Name), html.EscapeString(it.Phone), it.DaysWaiting, flag)
	}
	body := fmt.Sprintf(`<div style="font-family:Arial,sans-serif;color:#0f172a;">
<p>Good morning,</p>
<p>%d member(s) are waiting for your approval on the GNAG Zone 5 workspace.</p>
<table style="border-collapse:collapse;font-size:14px;" border="1" cellspacing="0" cellpadding="0">
<tr style="background:#f1f5f9;"><th style="padding:6px 10px;text-align:left;">Member no.</th><th style="padding:6px 10px;text-align:left;">Name</th><th style="padding:6px 10px;text-align:left;">Phone</th><th style="padding:6px 10px;text-align:left;">Waiting</th></tr>
%s
</table>
<p style="font-size:12px;color:#64748b;">Sign in to the workspace and open Approvals to approve, return or reject each member.</p>
</div>`, len(items), rows.String())
	return m.send(toEmail, fmt.Sprintf("%d member(s) awaiting your approval", len(items)), body)
}
