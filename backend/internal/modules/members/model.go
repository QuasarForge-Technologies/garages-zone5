package members

import (
	"time"
)

type Member struct {
	ID                   string    `gorm:"primaryKey;type:varchar(50)" json:"id"`
	MemberNo             string    `gorm:"uniqueIndex;type:varchar(50);not null" json:"memberNo"`
	Name                 string    `gorm:"type:varchar(150);not null" json:"name"`
	Phone                string    `gorm:"type:varchar(50);not null" json:"phone"`
	Email                string    `gorm:"type:varchar(150)" json:"email"`
	WorkshopID           string    `gorm:"type:varchar(50)" json:"workshopId"`
	Chapter              string    `gorm:"type:varchar(100)" json:"chapter"`
	Specialization       string    `gorm:"type:varchar(100)" json:"specialization"`
	Joined               string    `gorm:"type:varchar(20)" json:"joined"`
	Status               string    `gorm:"type:varchar(50);default:'Active'" json:"status"` // Active, Probation, Suspended, Retired
	Photo                string    `gorm:"type:text" json:"photo"`
	NextOfKinName        string    `gorm:"type:varchar(150)" json:"nextOfKinName"`
	NextOfKinRelationship string   `gorm:"type:varchar(100)" json:"nextOfKinRelationship"`
	NextOfKinPhone       string    `gorm:"type:varchar(50)" json:"nextOfKinPhone"`
	NextOfKinPhoto       string    `gorm:"type:text" json:"nextOfKinPhoto"`
	CreatedAt            time.Time `json:"created_at"`
	UpdatedAt            time.Time `json:"updated_at"`
}
