package finance

import "time"

type Bill struct {
	ID          string    `gorm:"primaryKey;type:varchar(50)" json:"id"`
	MemberID    string    `gorm:"type:varchar(50);not null" json:"memberId"`
	MemberName  string    `gorm:"type:varchar(150);not null" json:"memberName"`
	Description string    `gorm:"type:varchar(255);not null" json:"description"`
	Amount      float64   `gorm:"type:decimal(12,2);not null" json:"amount"`
	Paid        float64   `gorm:"type:decimal(12,2);default:0" json:"paid"`
	Issued      string    `gorm:"type:varchar(20)" json:"issued"`
	Due         string    `gorm:"type:varchar(20)" json:"due"`
	Status      string    `gorm:"type:varchar(50);default:'Pending'" json:"status"` // Pending, Partially paid, Paid, Overdue
	Version     int       `gorm:"default:0" json:"-"`                               // optimistic lock for concurrent payments
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Payment struct {
	ID           string  `gorm:"primaryKey;type:varchar(50)" json:"id"`
	ReceiptNo    string  `gorm:"uniqueIndex;type:varchar(50);not null" json:"receiptNo"`
	BillID       string  `gorm:"type:varchar(50);not null" json:"billId"`
	MemberID     string  `gorm:"type:varchar(50);not null" json:"memberId"`
	Amount       float64 `gorm:"type:decimal(12,2);not null" json:"amount"`
	Date         string  `gorm:"type:varchar(20)" json:"date"`
	Method       string  `gorm:"type:varchar(50)" json:"method"` // Mobile Money, Bank Transfer, Cash, Cheque
	Verification string  `gorm:"type:varchar(100)" json:"verification"`
	// Totals as they stood when this payment was recorded, so a receipt printed later still matches.
	TotalBilled *float64  `gorm:"type:decimal(12,2)" json:"totalBilled"`
	TotalPaid   *float64  `gorm:"type:decimal(12,2)" json:"totalPaid"`
	BalanceLeft *float64  `gorm:"type:decimal(12,2)" json:"balanceLeft"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}
