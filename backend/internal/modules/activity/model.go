package activity

import "time"

type Activity struct {
	ID          string    `gorm:"primaryKey;type:varchar(50)" json:"id"`
	Label       string    `gorm:"type:varchar(150);not null" json:"label"`
	Description string    `gorm:"type:text;not null" json:"description"`
	Date        string    `gorm:"type:varchar(20)" json:"date"`
	Actor       string    `gorm:"type:varchar(150)" json:"actor"`
	CreatedAt   time.Time `json:"created_at"`
}
