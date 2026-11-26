package finance

import (
	"context"
	"fmt"
	"log"
	"math/rand"
	"strings"
	"time"

	"garages-zone5-backend/internal/modules/members"
	appErrors "garages-zone5-backend/internal/platform/errors"
	"garages-zone5-backend/internal/platform/mailer"
)

type Service interface {
	GetAllBills(ctx context.Context) ([]BillDTO, error)
	GetBillByID(ctx context.Context, id string) (*BillDTO, error)
	CreateBill(ctx context.Context, input CreateBillDTO) (*BillDTO, error)
	CreateBatchBills(ctx context.Context, input CreateBatchBillsDTO) ([]BillDTO, error)
	DeleteBill(ctx context.Context, id string) error

	GetAllPayments(ctx context.Context) ([]PaymentDTO, error)
	RecordPayment(ctx context.Context, input RecordPaymentDTO) (*PaymentDTO, error)
	GetFinanceSummary(ctx context.Context) (*FinanceSummaryDTO, error)
}

type service struct {
	repo          Repository
	memberService members.Service
	mailer        mailer.Mailer
}

func NewService(repo Repository, memberService members.Service, mailer mailer.Mailer) Service {
	return &service{
		repo:          repo,
		memberService: memberService,
		mailer:        mailer,
	}
}

func (s *service) GetAllBills(ctx context.Context) ([]BillDTO, error) {
	bills, err := s.repo.FindAllBills(ctx)
	if err != nil {
		return nil, err
	}
	return ToBillDTOList(bills), nil
}

func (s *service) GetBillByID(ctx context.Context, id string) (*BillDTO, error) {
	b, err := s.repo.FindBillByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if b == nil {
		return nil, appErrors.NewNotFoundError("bill not found")
	}
	dto := ToBillDTO(b)
	return &dto, nil
}

func (s *service) CreateBill(ctx context.Context, input CreateBillDTO) (*BillDTO, error) {
	id := fmt.Sprintf("BL-%d%03d", time.Now().Unix()%100000, rand.Intn(1000))
	issued := time.Now().Format("2006-01-02")
	status := "Pending"
	if input.Due < issued {
		status = "Overdue"
	}

	b := &Bill{
		ID:          id,
		MemberID:    input.MemberID,
		MemberName:  input.MemberName,
		Description: input.Description,
		Amount:      input.Amount,
		Paid:        0,
		Issued:      issued,
		Due:         input.Due,
		Status:      status,
	}

	if err := s.repo.CreateBill(ctx, b); err != nil {
		return nil, err
	}

	// Send invoice notification email asynchronously
	if s.mailer != nil && s.memberService != nil && input.MemberID != "" {
		memberID := input.MemberID
		billID := b.ID
		billDesc := b.Description
		billAmount := b.Amount
		billIssued := b.Issued
		billDue := b.Due
		customEmail := strings.TrimSpace(input.MemberEmail)
		customPhone := strings.TrimSpace(input.MemberPhone)

		go func() {
			bgCtx := context.Background()
			member, err := s.memberService.GetByID(bgCtx, memberID)
			if err != nil || member == nil {
				log.Printf("[Email] Could not load member '%s' for bill notification: %v", memberID, err)
				return
			}

			// If the user provided/corrected member email or phone during bill creation, update member record
			if customEmail != "" && (member.Email != customEmail || (customPhone != "" && member.Phone != customPhone)) {
				up := members.UpdateMemberDTO{Email: customEmail}
				if customPhone != "" {
					up.Phone = customPhone
				}
				if _, err := s.memberService.Update(bgCtx, memberID, up); err != nil {
					log.Printf("[Email] Warning: could not update member contact info: %v", err)
				}
			}

			targetEmail := customEmail
			if targetEmail == "" {
				targetEmail = member.Email
			}
			if targetEmail == "" {
				log.Printf("[Email] Member %s (%s) has no email on file; skipping bill notification", member.Name, member.MemberNo)
				return
			}

			if err := s.mailer.SendBillNotification(bgCtx, targetEmail, member.Name, member.MemberNo, billID, billDesc, billAmount, billIssued, billDue); err != nil {
				log.Printf("[Email] Failed to send bill notification to %s: %v", targetEmail, err)
			}
		}()
	}

	dto := ToBillDTO(b)
	return &dto, nil
}

func (s *service) CreateBatchBills(ctx context.Context, input CreateBatchBillsDTO) ([]BillDTO, error) {
	issued := time.Now().Format("2006-01-02")
	status := "Pending"
	if input.Due < issued {
		status = "Overdue"
	}

	var createdBills []BillDTO
	for _, item := range input.Bills {
		id := fmt.Sprintf("BL-%d%03d", time.Now().Unix()%100000, rand.Intn(1000))
		desc := strings.TrimSpace(item.Description)
		if desc == "" {
			desc = strings.TrimSpace(input.Description)
		}
		if input.Category != "" && !strings.HasPrefix(desc, input.Category) && input.Category != "Other" {
			desc = fmt.Sprintf("%s · %s", input.Category, desc)
		}

		b := &Bill{
			ID:          id,
			MemberID:    item.MemberID,
			MemberName:  item.MemberName,
			Description: desc,
			Amount:      item.Amount,
			Paid:        0,
			Issued:      issued,
			Due:         input.Due,
			Status:      status,
		}

		if err := s.repo.CreateBill(ctx, b); err != nil {
			return nil, err
		}

		// Send invoice notification email asynchronously
		if s.mailer != nil && s.memberService != nil && item.MemberID != "" {
			memberID := item.MemberID
			billID := b.ID
			billDesc := b.Description
			billAmount := b.Amount
			billIssued := b.Issued
			billDue := b.Due
			customEmail := strings.TrimSpace(item.MemberEmail)
			customPhone := strings.TrimSpace(item.MemberPhone)

			go func() {
				bgCtx := context.Background()
				member, err := s.memberService.GetByID(bgCtx, memberID)
				if err != nil || member == nil {
					return
				}

				if customEmail != "" && (member.Email != customEmail || (customPhone != "" && member.Phone != customPhone)) {
					up := members.UpdateMemberDTO{Email: customEmail}
					if customPhone != "" {
						up.Phone = customPhone
					}
					_, _ = s.memberService.Update(bgCtx, memberID, up)
				}

				targetEmail := customEmail
				if targetEmail == "" {
					targetEmail = member.Email
				}
				if targetEmail != "" {
					_ = s.mailer.SendBillNotification(bgCtx, targetEmail, member.Name, member.MemberNo, billID, billDesc, billAmount, billIssued, billDue)
				}
			}()
		}

		createdBills = append(createdBills, ToBillDTO(b))
	}

	return createdBills, nil
}

func (s *service) DeleteBill(ctx context.Context, id string) error {
	payments, err := s.repo.FindPaymentsByBillID(ctx, id)
	if err != nil {
		return err
	}
	if len(payments) > 0 {
		return appErrors.NewBadRequestError("cannot delete bill that has recorded payments")
	}

	return s.repo.DeleteBill(ctx, id)
}

func (s *service) GetAllPayments(ctx context.Context) ([]PaymentDTO, error) {
	payments, err := s.repo.FindAllPayments(ctx)
	if err != nil {
		return nil, err
	}
	return ToPaymentDTOList(payments), nil
}

func (s *service) RecordPayment(ctx context.Context, input RecordPaymentDTO) (*PaymentDTO, error) {
	bill, err := s.repo.FindBillByID(ctx, input.BillID)
	if err != nil {
		return nil, err
	}
	if bill == nil {
		return nil, appErrors.NewNotFoundError("bill not found")
	}

	remaining := bill.Amount - bill.Paid
	if input.Amount <= 0 || input.Amount > remaining {
		return nil, appErrors.NewBadRequestError(fmt.Sprintf("payment amount must be between 0.01 and remaining balance (%.2f)", remaining))
	}

	count, _ := s.repo.CountPayments(ctx)
	receiptNo := fmt.Sprintf("REC-%04d", count+1)
	paymentID := fmt.Sprintf("PAY-%d%03d", time.Now().Unix()%100000, rand.Intn(1000))
	today := time.Now().Format("2006-01-02")

	payment := &Payment{
		ID:           paymentID,
		ReceiptNo:    receiptNo,
		BillID:       bill.ID,
		MemberID:     bill.MemberID,
		Amount:       input.Amount,
		Date:         today,
		Method:       input.Method,
		Verification: "Verified Record",
	}

	if err := s.repo.CreatePayment(ctx, payment); err != nil {
		return nil, err
	}

	// Update bill paid amount and status
	bill.Paid += input.Amount
	if bill.Paid >= bill.Amount {
		bill.Status = "Paid"
	} else {
		bill.Status = "Partially paid"
	}

	if err := s.repo.UpdateBill(ctx, bill); err != nil {
		return nil, err
	}

	// Send payment receipt email asynchronously
	if s.mailer != nil && s.memberService != nil && bill.MemberID != "" {
		memberID := bill.MemberID
		receiptNo := payment.ReceiptNo
		billDesc := bill.Description
		payAmount := payment.Amount
		remBalance := bill.Amount - bill.Paid
		payDate := payment.Date
		payMethod := payment.Method
		billStat := bill.Status
		customEmail := strings.TrimSpace(input.MemberEmail)
		customPhone := strings.TrimSpace(input.MemberPhone)

		go func() {
			bgCtx := context.Background()
			member, err := s.memberService.GetByID(bgCtx, memberID)
			if err != nil || member == nil {
				log.Printf("[Email] Could not load member '%s' for payment receipt: %v", memberID, err)
				return
			}

			// If the user provided/confirmed member email or phone during payment recording, update member record
			if customEmail != "" && (member.Email != customEmail || (customPhone != "" && member.Phone != customPhone)) {
				up := members.UpdateMemberDTO{Email: customEmail}
				if customPhone != "" {
					up.Phone = customPhone
				}
				if _, err := s.memberService.Update(bgCtx, memberID, up); err != nil {
					log.Printf("[Email] Warning: could not update member contact info: %v", err)
				}
			}

			targetEmail := customEmail
			if targetEmail == "" {
				targetEmail = member.Email
			}
			if targetEmail == "" {
				log.Printf("[Email] Member %s (%s) has no email on file; skipping payment receipt email", member.Name, member.MemberNo)
				return
			}

			if err := s.mailer.SendPaymentReceipt(bgCtx, targetEmail, member.Name, member.MemberNo, receiptNo, billDesc, payAmount, remBalance, payDate, payMethod, billStat); err != nil {
				log.Printf("[Email] Failed to send payment receipt to %s: %v", targetEmail, err)
			}
		}()
	}

	dto := ToPaymentDTO(payment)
	return &dto, nil
}

func (s *service) GetFinanceSummary(ctx context.Context) (*FinanceSummaryDTO, error) {
	bills, err := s.repo.FindAllBills(ctx)
	if err != nil {
		return nil, err
	}

	var summary FinanceSummaryDTO
	for _, b := range bills {
		summary.TotalBilled += b.Amount
		summary.TotalCollected += b.Paid
		switch b.Status {
		case "Paid":
			summary.PaidCount++
		case "Overdue":
			summary.OverdueCount++
		default:
			summary.PendingCount++
		}
	}
	summary.TotalOutstanding = summary.TotalBilled - summary.TotalCollected

	return &summary, nil
}
