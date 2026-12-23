package finance

type BillDTO struct {
	ID          string  `json:"id"`
	MemberID    string  `json:"memberId"`
	MemberName  string  `json:"memberName"`
	Description string  `json:"description"`
	Amount      float64 `json:"amount"`
	Paid        float64 `json:"paid"`
	Issued      string  `json:"issued"`
	Due         string  `json:"due"`
	Status      string  `json:"status"`
}

type CreateBillDTO struct {
	MemberID    string  `json:"memberId"`
	MemberName  string  `json:"memberName" binding:"required"`
	Description string  `json:"description" binding:"required"`
	Amount      float64 `json:"amount" binding:"required,gt=0"`
	Due         string  `json:"due" binding:"required"`
	MemberEmail string  `json:"memberEmail"`
	MemberPhone string  `json:"memberPhone"`
}

type CreateBatchItemDTO struct {
	MemberID    string  `json:"memberId"`
	MemberName  string  `json:"memberName" binding:"required"`
	Amount      float64 `json:"amount" binding:"required,gt=0"`
	MemberEmail string  `json:"memberEmail"`
	MemberPhone string  `json:"memberPhone"`
	Description string  `json:"description"`
}

type CreateBatchBillsDTO struct {
	Category    string               `json:"category"`
	Description string               `json:"description" binding:"required"`
	Due         string               `json:"due" binding:"required"`
	Bills       []CreateBatchItemDTO `json:"bills" binding:"required,min=1"`
}

type PaymentDTO struct {
	ID           string   `json:"id"`
	ReceiptNo    string   `json:"receiptNo"`
	BillID       string   `json:"billId"`
	MemberID     string   `json:"memberId"`
	Amount       float64  `json:"amount"`
	Date         string   `json:"date"`
	Method       string   `json:"method"`
	Verification string   `json:"verification"`
	TotalBilled  *float64 `json:"totalBilled"`
	TotalPaid    *float64 `json:"totalPaid"`
	BalanceLeft  *float64 `json:"balanceLeft"`
}

type RecordPaymentDTO struct {
	BillID      string  `json:"billId" binding:"required"`
	Amount      float64 `json:"amount" binding:"required,gt=0"`
	Method      string  `json:"method" binding:"required"`
	MemberEmail string  `json:"memberEmail"`
	MemberPhone string  `json:"memberPhone"`
}

type FinanceSummaryDTO struct {
	TotalBilled      float64 `json:"totalBilled"`
	TotalCollected   float64 `json:"totalCollected"`
	TotalOutstanding float64 `json:"totalOutstanding"`
	PendingCount     int     `json:"pendingCount"`
	OverdueCount     int     `json:"overdueCount"`
	PaidCount        int     `json:"paidCount"`
}

func ToBillDTO(b *Bill) BillDTO {
	return BillDTO{
		ID:          b.ID,
		MemberID:    b.MemberID,
		MemberName:  b.MemberName,
		Description: b.Description,
		Amount:      b.Amount,
		Paid:        b.Paid,
		Issued:      b.Issued,
		Due:         b.Due,
		// Derived on every read so the status is never stale (e.g. an unpaid bill that has passed its due date).
		Status: billStatus(b.Amount, b.Paid, b.Due, today()),
	}
}

func ToBillDTOList(list []Bill) []BillDTO {
	res := make([]BillDTO, len(list))
	for i := range list {
		res[i] = ToBillDTO(&list[i])
	}
	return res
}

func ToPaymentDTO(p *Payment) PaymentDTO {
	return PaymentDTO{
		ID:           p.ID,
		ReceiptNo:    p.ReceiptNo,
		BillID:       p.BillID,
		MemberID:     p.MemberID,
		Amount:       p.Amount,
		Date:         p.Date,
		Method:       p.Method,
		Verification: p.Verification,
		TotalBilled:  p.TotalBilled,
		TotalPaid:    p.TotalPaid,
		BalanceLeft:  p.BalanceLeft,
	}
}

func ToPaymentDTOList(list []Payment) []PaymentDTO {
	res := make([]PaymentDTO, len(list))
	for i := range list {
		res[i] = ToPaymentDTO(&list[i])
	}
	return res
}

// RecordMemberPaymentDTO pays against a member's cumulative balance across all open bills.
type RecordMemberPaymentDTO struct {
	MemberID    string  `json:"memberId" binding:"required"`
	Amount      float64 `json:"amount" binding:"required,gt=0"`
	Method      string  `json:"method" binding:"required"`
	MemberEmail string  `json:"memberEmail"`
	MemberPhone string  `json:"memberPhone"`
}

// MemberPaymentResultDTO lists the payments created (one per bill they touched) and the remaining balance.
type MemberPaymentResultDTO struct {
	Payments    []PaymentDTO `json:"payments"`
	Outstanding float64      `json:"outstanding"`
}
