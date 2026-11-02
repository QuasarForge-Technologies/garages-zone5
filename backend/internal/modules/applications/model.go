package applications

import "time"

type Application struct {
	ID                   string    `gorm:"primaryKey;type:varchar(50)" json:"id"`
	Applicant            string    `gorm:"type:varchar(150);not null" json:"applicant"`
	Phone                string    `gorm:"type:varchar(50);not null" json:"phone"`
	Email                string    `gorm:"type:varchar(150)" json:"email"`
	WorkshopID           string    `gorm:"type:varchar(50)" json:"workshopId"`
	Chapter              string    `gorm:"type:varchar(100)" json:"chapter"`
	Specialization       string    `gorm:"type:varchar(100)" json:"specialization"`
	Status               string    `gorm:"type:varchar(50);default:'Pending review'" json:"status"`
	Submitted            string    `gorm:"type:varchar(20)" json:"submitted"`
	DecisionDate         string    `gorm:"type:varchar(20)" json:"decisionDate"`
	DecisionReason       string    `gorm:"type:text" json:"decisionReason"`
	MemberID             string    `gorm:"type:varchar(50)" json:"memberId"`
	NextOfKinName        string    `gorm:"type:varchar(150)" json:"nextOfKinName"`
	NextOfKinRelationship string   `gorm:"type:varchar(100)" json:"nextOfKinRelationship"`
	NextOfKinPhone       string    `gorm:"type:varchar(50)" json:"nextOfKinPhone"`
	CreatedAt            time.Time `json:"created_at"`
	UpdatedAt            time.Time `json:"updated_at"`
}
