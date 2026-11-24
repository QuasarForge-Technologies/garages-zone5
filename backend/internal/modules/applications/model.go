package applications

import "time"

type Application struct {
	ID             string    `gorm:"primaryKey;type:varchar(50)" json:"id"`
	Applicant      string    `gorm:"type:varchar(150);not null" json:"applicant"`
	Phone          string    `gorm:"type:varchar(50);not null" json:"phone"`
	Email          string    `gorm:"type:varchar(150)" json:"email"`
	WorkshopID     string    `gorm:"type:varchar(50)" json:"workshopId"`
	Chapter        string    `gorm:"type:varchar(100)" json:"chapter"`
	Specialization string    `gorm:"type:varchar(100)" json:"specialization"`
	Status         string    `gorm:"type:varchar(50);default:'Pending review'" json:"status"`
	Submitted      string    `gorm:"type:varchar(20)" json:"submitted"`
	DecisionDate   string    `gorm:"type:varchar(20)" json:"decisionDate"`
	DecisionReason string    `gorm:"type:text" json:"decisionReason"`
	MemberID       string    `gorm:"type:varchar(50)" json:"memberId"`
	Photo          string    `gorm:"type:text" json:"photo"`

	// Personal Info (GNAG Form Section 2)
	Nationality        string `gorm:"type:varchar(100)" json:"nationality"`
	Region             string `gorm:"type:varchar(100)" json:"region"`
	Zone               string `gorm:"type:varchar(100)" json:"zone"`
	HomeTown           string `gorm:"type:varchar(100)" json:"homeTown"`
	District           string `gorm:"type:varchar(100)" json:"district"`
	MaritalStatus      string `gorm:"type:varchar(50)" json:"maritalStatus"`
	DependentsCount    int    `json:"dependentsCount"`
	ResidentialAddress string `gorm:"type:text" json:"residentialAddress"`
	DigitalAddress     string `gorm:"type:varchar(50)" json:"digitalAddress"`
	NearestLandmark    string `gorm:"type:varchar(150)" json:"nearestLandmark"`

	// Identification Documents (GNAG Form Section 2)
	VoterIDNo       string `gorm:"type:varchar(50)" json:"voterIdNo"`
	GhanaCardNo     string `gorm:"type:varchar(50)" json:"ghanaCardNo"`
	PassportNo      string `gorm:"type:varchar(50)" json:"passportNo"`
	DriverLicenseNo string `gorm:"type:varchar(50)" json:"driverLicenseNo"`
	NHIANo          string `gorm:"type:varchar(50)" json:"nhiaNo"`

	// Dependants' Information (GNAG Form Section 3)
	SpouseName            string `gorm:"type:varchar(150)" json:"spouseName"`
	SpousePhone           string `gorm:"type:varchar(50)" json:"spousePhone"`
	MotherName            string `gorm:"type:varchar(150)" json:"motherName"`
	MotherDOB             string `gorm:"type:varchar(50)" json:"motherDob"`
	MotherPhone           string `gorm:"type:varchar(50)" json:"motherPhone"`
	FatherName            string `gorm:"type:varchar(150)" json:"fatherName"`
	FatherDOB             string `gorm:"type:varchar(50)" json:"fatherDob"`
	FatherPhone           string `gorm:"type:varchar(50)" json:"fatherPhone"`
	ChildrenCount         int    `json:"childrenCount"`
	NextOfKinName         string `gorm:"type:varchar(150)" json:"nextOfKinName"`
	NextOfKinRelationship string `gorm:"type:varchar(100)" json:"nextOfKinRelationship"`
	NextOfKinPhone        string `gorm:"type:varchar(50)" json:"nextOfKinPhone"`
	NextOfKinPhoto        string `gorm:"type:text" json:"nextOfKinPhoto"`

	// Membership Information (GNAG Form Section 4)
	IsExecutive               bool   `json:"isExecutive"`
	ExecutiveNationalPosition string `gorm:"type:varchar(100)" json:"executiveNationalPosition"`
	ExecutiveRegionalPosition string `gorm:"type:varchar(100)" json:"executiveRegionalPosition"`
	ExecutiveZonalPosition    string `gorm:"type:varchar(100)" json:"executiveZonalPosition"`
	MembershipCategory        string `gorm:"type:varchar(50)" json:"membershipCategory"`
	TradeType                 string `gorm:"type:varchar(100)" json:"tradeType"`
	ShopName                  string `gorm:"type:varchar(150)" json:"shopName"`
	ShopLocation              string `gorm:"type:varchar(150)" json:"shopLocation"`
	MembershipDuration        string `gorm:"type:varchar(50)" json:"membershipDuration"`
	WorkersCount              int    `json:"workersCount"`

	// Declaration and Administrative (GNAG Form Sections 5 & 6)
	Signature           string `gorm:"type:text" json:"signature"`
	DeclarationAccepted bool   `json:"declarationAccepted"`
	DeclarationDate     string `gorm:"type:varchar(50)" json:"declarationDate"`
	OurRef              string `gorm:"type:varchar(50)" json:"ourRef"`
	YourRef             string `gorm:"type:varchar(50)" json:"yourRef"`

	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
