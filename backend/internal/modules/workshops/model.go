package workshops

import "time"

type Workshop struct {
	ID             string    `gorm:"primaryKey;type:varchar(50)" json:"id"`
	Name           string    `gorm:"type:varchar(150);not null" json:"name"`
	Location       string    `gorm:"type:varchar(200);not null" json:"location"`
	Services       string    `gorm:"type:text" json:"services"`
	Specialization string    `gorm:"type:varchar(100)" json:"specialization"`
	LandSize       string    `gorm:"type:varchar(100)" json:"landSize"`
	YearAllocated  string    `gorm:"type:varchar(20)" json:"yearAllocated"`
	Capacity       int       `gorm:"default:10" json:"capacity"`
	ContactPerson  string    `gorm:"type:varchar(100)" json:"contactPerson"`
	ContactPhone   string    `gorm:"type:varchar(50)" json:"contactPhone"`
	Status         string    `gorm:"type:varchar(50);default:'Active'" json:"status"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}
