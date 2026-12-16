package members

import (
	"time"
)

type Member struct {
	ID                    string    `gorm:"primaryKey;type:varchar(50)" json:"id"`
	MemberNo              string    `gorm:"uniqueIndex;type:varchar(50);not null" json:"memberNo"`
	Name                  string    `gorm:"type:varchar(150);not null" json:"name"`
	Phone                 string    `gorm:"type:varchar(50);not null" json:"phone"`
	Email                 string    `gorm:"type:varchar(150)" json:"email"`
	WorkshopID            string    `gorm:"type:varchar(50)" json:"workshopId"`
	Chapter               string    `gorm:"type:varchar(100)" json:"chapter"`
	Specialization        string    `gorm:"type:varchar(100)" json:"specialization"`
	MembershipCategory    string    `gorm:"type:varchar(50)" json:"membershipCategory"`
	Joined                string    `gorm:"type:varchar(20)" json:"joined"`
	Status                string    `gorm:"type:varchar(50);default:'Active'" json:"status"` // Active, Probation, Suspended, Retired
	Photo                 string    `gorm:"type:text" json:"photo"`
	NextOfKinName         string    `gorm:"type:varchar(150)" json:"nextOfKinName"`
	NextOfKinRelationship string    `gorm:"type:varchar(100)" json:"nextOfKinRelationship"`
	NextOfKinPhone        string    `gorm:"type:varchar(50)" json:"nextOfKinPhone"`
	NextOfKinPhoto        string    `gorm:"type:text" json:"nextOfKinPhoto"`
	ReviewNote            string    `gorm:"type:text" json:"reviewNote"`
	CreatedAt             time.Time `json:"created_at"`
	UpdatedAt             time.Time `json:"updated_at"`
}

// Member statuses. Members added by anyone other than the Chairman wait for approval.
const (
	StatusActive           = "Active"
	StatusAwaitingApproval = "Awaiting approval"
	StatusRejected         = "Rejected"
	StatusCorrection       = "Correction requested"

	RoleChairman  = "Chairman"
	RoleSecretary = "Secretary"
)

// Membership categories. Stored values match the registration form.
const (
	CategoryMaster     = "Master"
	CategoryApprentice = "Apprentice"
	CategoryAssociate  = "Associate Member"
)

// ValidCategory reports whether c is one of the three membership categories.
func ValidCategory(c string) bool {
	return c == CategoryMaster || c == CategoryApprentice || c == CategoryAssociate
}
