package finance

import (
	"context"
	"errors"
	"fmt"
	"log"
	"math"
	"strings"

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
	RecordMemberPayment(ctx context.Context, input RecordMemberPaymentDTO) (*MemberPaymentResultDTO, error)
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
	issued := today()
	amount := roundMoney(input.Amount)

	b := &Bill{
		ID:          newID("BL"),
		MemberID:    input.MemberID,
		MemberName:  input.MemberName,
		Description: input.Description,
		Amount:      amount,
		Paid:        0,
		Issued:      issued,
		Due:         input.Due,
		Status:      billStatus(amount, 0, input.Due, issued),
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
				if _, err := s.memberService.Update(bgCtx, memberID, up, ""); err != nil {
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
	issued := today()

	var createdBills []BillDTO
	for _, item := range input.Bills {
		amount := roundMoney(item.Amount)
		desc := strings.TrimSpace(item.Description)
		if desc == "" {
			desc = strings.TrimSpace(input.Description)
		}
		if input.Category != "" && !strings.HasPrefix(desc, input.Category) && input.Category != "Other" {
			desc = fmt.Sprintf("%s · %s", input.Category, desc)
		}

		b := &Bill{
			ID:          newID("BL"),
			MemberID:    item.MemberID,
			MemberName:  item.MemberName,
			Description: desc,
			Amount:      amount,
			Paid:        0,
			Issued:      issued,
			Due:         input.Due,
			Status:      billStatus(amount, 0, input.Due, issued),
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
					_, _ = s.memberService.Update(bgCtx, memberID, up, "")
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
	amount := roundMoney(input.Amount)
	if amount <= 0 {
		return nil, appErrors.NewBadRequestError("payment amount must be greater than 0")
	}

	var (
		bill    *Bill
		payment *Payment
		err     error
	)
	// Retry on concurrency conflicts (e.g. two payments racing on one bill). Business
	// errors such as overpayment are returned immediately.
	for attempt := 0; attempt < 3; attempt++ {
		bill, payment, err = s.repo.RecordPaymentTx(ctx, input.BillID, amount, input.Method, today())
		if err == nil || isAppError(err) {
			break
		}
	}
	if err != nil {
		return nil, err
	}

	s.sendReceiptAsync(bill.MemberID, strings.TrimSpace(input.MemberEmail), strings.TrimSpace(input.MemberPhone),
		payment.ReceiptNo, bill.Description, payment.Amount, roundMoney(bill.Amount-bill.Paid), payment.Date, payment.Method, bill.Status)

	dto := ToPaymentDTO(payment)
	return &dto, nil
}

func (s *service) GetFinanceSummary(ctx context.Context) (*FinanceSummaryDTO, error) {
	bills, err := s.repo.FindAllBills(ctx)
	if err != nil {
		return nil, err
	}

	on := today()
	var summary FinanceSummaryDTO
	for _, b := range bills {
		amount, paid := roundMoney(b.Amount), roundMoney(b.Paid)
		summary.TotalBilled += amount
		summary.TotalCollected += paid
		summary.TotalOutstanding += roundMoney(math.Max(0, amount-paid))
		switch billStatus(b.Amount, b.Paid, b.Due, on) {
		case "Paid":
			summary.PaidCount++
		case "Overdue":
			summary.OverdueCount++
		default:
			summary.PendingCount++
		}
	}
	summary.TotalBilled = roundMoney(summary.TotalBilled)
	summary.TotalCollected = roundMoney(summary.TotalCollected)
	summary.TotalOutstanding = roundMoney(summary.TotalOutstanding)

	return &summary, nil
}

func isAppError(err error) bool {
	var appErr *appErrors.AppError
	return errors.As(err, &appErr)
}

// RecordMemberPayment applies one payment to a member's cumulative balance, oldest bill first.
func (s *service) RecordMemberPayment(ctx context.Context, input RecordMemberPaymentDTO) (*MemberPaymentResultDTO, error) {
	// Bills without a linked member can only be paid one by one, by bill ID.
	if strings.TrimSpace(input.MemberID) == "" {
		return nil, appErrors.NewBadRequestError("choose a registered member to pay their balance")
	}
	amount := roundMoney(input.Amount)
	if amount <= 0 {
		return nil, appErrors.NewBadRequestError("payment amount must be greater than 0")
	}

	var (
		payments  []Payment
		remaining float64
		err       error
	)
	for attempt := 0; attempt < 3; attempt++ {
		payments, remaining, err = s.repo.RecordMemberPaymentTx(ctx, input.MemberID, amount, input.Method, today())
		if err == nil || isAppError(err) {
			break
		}
	}
	if err != nil {
		return nil, err
	}

	// One receipt email for the whole payment, quoting the first receipt number and the balance left.
	status := "Partially paid"
	if remaining <= 0 {
		status = "Paid"
	}
	first := payments[0]
	s.sendReceiptAsync(input.MemberID, strings.TrimSpace(input.MemberEmail), strings.TrimSpace(input.MemberPhone),
		first.ReceiptNo, fmt.Sprintf("Cumulative balance across %d bill(s)", len(payments)), amount, remaining, first.Date, first.Method, status)

	return &MemberPaymentResultDTO{Payments: ToPaymentDTOList(payments), Outstanding: remaining}, nil
}

// sendReceiptAsync emails a payment receipt in the background. Failures are logged, not returned.
func (s *service) sendReceiptAsync(memberID, customEmail, customPhone, receiptNo, billDesc string, payAmount, remBalance float64, payDate, payMethod, billStat string) {
	if s.mailer == nil || s.memberService == nil || memberID == "" {
		return
	}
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
			if _, err := s.memberService.Update(bgCtx, memberID, up, ""); err != nil {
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
