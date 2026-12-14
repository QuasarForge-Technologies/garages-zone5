package plots

import "time"

type Plot struct {
	ID          string `gorm:"primaryKey;type:varchar(50)" json:"id"`
	Location    string `gorm:"type:varchar(200);not null" json:"location"`
	Zone        string `gorm:"type:varchar(100)" json:"zone"`
	Dimensions  string `gorm:"type:varchar(100)" json:"dimensions"`
	Status      string `gorm:"type:varchar(50);default:'Available'" json:"status"` // Available, Allocated, Owned
	MemberID    string `gorm:"type:varchar(50)" json:"memberId"`
	AllocatedOn string `gorm:"type:varchar(20)" json:"allocatedOn"`
	// A request from a non-chairman waits here until the chairman approves or rejects it.
	PendingAction   string    `gorm:"type:varchar(20)" json:"pendingAction"` // "", "allocate", "mark-owned"
	PendingMemberID string    `gorm:"type:varchar(50)" json:"pendingMemberId"`
	RequestedBy     string    `gorm:"type:varchar(150)" json:"requestedBy"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}
