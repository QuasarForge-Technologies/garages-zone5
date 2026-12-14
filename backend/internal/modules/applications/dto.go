package applications

import "garages-zone5-backend/internal/modules/members"

type ApplicationResponseDTO struct {
	ID                   string               `json:"id"`
	Applicant            string               `json:"applicant"`
	Phone                string               `json:"phone"`
	Email                string               `json:"email"`
	WorkshopID           string               `json:"workshopId"`
	Chapter              string               `json:"chapter"`
	Specialization       string               `json:"specialization"`
	Status               string               `json:"status"`
	Submitted            string               `json:"submitted"`
	DecisionDate         string               `json:"decisionDate,omitempty"`
	DecisionReason       string               `json:"decisionReason,omitempty"`
	MemberID             string               `json:"memberId,omitempty"`
	Photo                string               `json:"photo,omitempty"`
	NextOfKinGhanaCardNo string               `json:"nextOfKinGhanaCardNo,omitempty"`
	NextOfKinPhoto       string               `json:"nextOfKinPhoto,omitempty"`
	NextOfKin            members.NextOfKinDTO `json:"nextOfKin"`

	// Additional Contacts / References
	Ref1Name         string `json:"ref1Name,omitempty"`
	Ref1Relationship string `json:"ref1Relationship,omitempty"`
	Ref1Phone        string `json:"ref1Phone,omitempty"`
	Ref1GhanaCardNo  string `json:"ref1GhanaCardNo,omitempty"`
	Ref1Photo        string `json:"ref1Photo,omitempty"`
	Ref2Name         string `json:"ref2Name,omitempty"`
	Ref2Relationship string `json:"ref2Relationship,omitempty"`
	Ref2Phone        string `json:"ref2Phone,omitempty"`
	Ref2GhanaCardNo  string `json:"ref2GhanaCardNo,omitempty"`
	Ref2Photo        string `json:"ref2Photo,omitempty"`

	// Personal Info
	Nationality        string `json:"nationality"`
	Region             string `json:"region"`
	Zone               string `json:"zone"`
	HomeTown           string `json:"homeTown"`
	District           string `json:"district"`
	MaritalStatus      string `json:"maritalStatus"`
	DependentsCount    int    `json:"dependentsCount"`
	ResidentialAddress string `json:"residentialAddress"`
	DigitalAddress     string `json:"digitalAddress"`
	NearestLandmark    string `json:"nearestLandmark"`

	// Identification
	VoterIDNo       string `json:"voterIdNo"`
	GhanaCardNo     string `json:"ghanaCardNo"`
	PassportNo      string `json:"passportNo"`
	DriverLicenseNo string `json:"driverLicenseNo"`
	NHIANo          string `json:"nhiaNo"`

	// Dependants
	SpouseName    string `json:"spouseName"`
	SpousePhone   string `json:"spousePhone"`
	MotherName    string `json:"motherName"`
	MotherDOB     string `json:"motherDob"`
	MotherPhone   string `json:"motherPhone"`
	FatherName    string `json:"fatherName"`
	FatherDOB     string `json:"fatherDob"`
	FatherPhone   string `json:"fatherPhone"`
	ChildrenCount int    `json:"childrenCount"`

	// Membership info
	IsExecutive               bool   `json:"isExecutive"`
	ExecutiveNationalPosition string `json:"executiveNationalPosition"`
	ExecutiveRegionalPosition string `json:"executiveRegionalPosition"`
	ExecutiveZonalPosition    string `json:"executiveZonalPosition"`
	MembershipCategory        string `json:"membershipCategory"`
	EducationLevel            string `json:"educationLevel,omitempty"`
	TradeType                 string `json:"tradeType"`
	ShopName                  string `json:"shopName"`
	ShopLocation              string `json:"shopLocation"`
	MembershipDuration        string `json:"membershipDuration"`
	WorkersCount              int    `json:"workersCount"`

	// Declaration & Admin
	Signature           string `json:"signature,omitempty"`
	DeclarationAccepted bool   `json:"declarationAccepted"`
	DeclarationDate     string `json:"declarationDate"`
	OurRef              string `json:"ourRef,omitempty"`
	YourRef             string `json:"yourRef,omitempty"`
}

type CreateApplicationDTO struct {
	Applicant            string                `json:"applicant" binding:"required"`
	Phone                string                `json:"phone" binding:"required"`
	Email                string                `json:"email"`
	WorkshopID           string                `json:"workshopId"`
	Chapter              string                `json:"chapter"`
	Specialization       string                `json:"specialization"`
	Photo                string                `json:"photo"`
	NextOfKinGhanaCardNo string                `json:"nextOfKinGhanaCardNo"`
	NextOfKinPhoto       string                `json:"nextOfKinPhoto"`
	NextOfKin            *members.NextOfKinDTO `json:"nextOfKin"`

	// Additional Contacts / References
	Ref1Name         string `json:"ref1Name"`
	Ref1Relationship string `json:"ref1Relationship"`
	Ref1Phone        string `json:"ref1Phone"`
	Ref1GhanaCardNo  string `json:"ref1GhanaCardNo"`
	Ref1Photo        string `json:"ref1Photo"`
	Ref2Name         string `json:"ref2Name"`
	Ref2Relationship string `json:"ref2Relationship"`
	Ref2Phone        string `json:"ref2Phone"`
	Ref2GhanaCardNo  string `json:"ref2GhanaCardNo"`
	Ref2Photo        string `json:"ref2Photo"`

	// Personal Info
	Nationality        string `json:"nationality"`
	Region             string `json:"region"`
	Zone               string `json:"zone"`
	HomeTown           string `json:"homeTown"`
	District           string `json:"district"`
	MaritalStatus      string `json:"maritalStatus"`
	DependentsCount    int    `json:"dependentsCount"`
	ResidentialAddress string `json:"residentialAddress"`
	DigitalAddress     string `json:"digitalAddress"`
	NearestLandmark    string `json:"nearestLandmark"`

	// Identification
	VoterIDNo       string `json:"voterIdNo"`
	GhanaCardNo     string `json:"ghanaCardNo"`
	PassportNo      string `json:"passportNo"`
	DriverLicenseNo string `json:"driverLicenseNo"`
	NHIANo          string `json:"nhiaNo"`

	// Dependants
	SpouseName    string `json:"spouseName"`
	SpousePhone   string `json:"spousePhone"`
	MotherName    string `json:"motherName"`
	MotherDOB     string `json:"motherDob"`
	MotherPhone   string `json:"motherPhone"`
	FatherName    string `json:"fatherName"`
	FatherDOB     string `json:"fatherDob"`
	FatherPhone   string `json:"fatherPhone"`
	ChildrenCount int    `json:"childrenCount"`

	// Membership Info
	IsExecutive               bool   `json:"isExecutive"`
	ExecutiveNationalPosition string `json:"executiveNationalPosition"`
	ExecutiveRegionalPosition string `json:"executiveRegionalPosition"`
	ExecutiveZonalPosition    string `json:"executiveZonalPosition"`
	MembershipCategory        string `json:"membershipCategory"`
	EducationLevel            string `json:"educationLevel,omitempty"`
	TradeType                 string `json:"tradeType"`
	ShopName                  string `json:"shopName"`
	ShopLocation              string `json:"shopLocation"`
	MembershipDuration        string `json:"membershipDuration"`
	WorkersCount              int    `json:"workersCount"`

	// Declaration & Admin
	Signature           string `json:"signature"`
	DeclarationAccepted bool   `json:"declarationAccepted"`
	DeclarationDate     string `json:"declarationDate"`
	OurRef              string `json:"ourRef"`
	YourRef             string `json:"yourRef"`
}

type ReviewApplicationDTO struct {
	Status string `json:"status" binding:"required,oneof=Approved Rejected"`
	Reason string `json:"reason"`
}

func ToApplicationDTO(a *Application) ApplicationResponseDTO {
	nokPhoto := a.NextOfKinPhoto
	return ApplicationResponseDTO{
		ID:                        a.ID,
		Applicant:                 a.Applicant,
		Phone:                     a.Phone,
		Email:                     a.Email,
		WorkshopID:                a.WorkshopID,
		Chapter:                   a.Chapter,
		Specialization:            a.Specialization,
		Status:                    a.Status,
		Submitted:                 a.Submitted,
		DecisionDate:              a.DecisionDate,
		DecisionReason:            a.DecisionReason,
		MemberID:                  a.MemberID,
		Photo:                     a.Photo,
		NextOfKinGhanaCardNo:      a.NextOfKinGhanaCardNo,
		NextOfKinPhoto:            a.NextOfKinPhoto,
		Ref1Name:                  a.Ref1Name,
		Ref1Relationship:          a.Ref1Relationship,
		Ref1Phone:                 a.Ref1Phone,
		Ref1GhanaCardNo:           a.Ref1GhanaCardNo,
		Ref1Photo:                 a.Ref1Photo,
		Ref2Name:                  a.Ref2Name,
		Ref2Relationship:          a.Ref2Relationship,
		Ref2Phone:                 a.Ref2Phone,
		Ref2GhanaCardNo:           a.Ref2GhanaCardNo,
		Ref2Photo:                 a.Ref2Photo,
		Nationality:               a.Nationality,
		Region:                    a.Region,
		Zone:                      a.Zone,
		HomeTown:                  a.HomeTown,
		District:                  a.District,
		MaritalStatus:             a.MaritalStatus,
		DependentsCount:           a.DependentsCount,
		ResidentialAddress:        a.ResidentialAddress,
		DigitalAddress:            a.DigitalAddress,
		NearestLandmark:           a.NearestLandmark,
		VoterIDNo:                 a.VoterIDNo,
		GhanaCardNo:               a.GhanaCardNo,
		PassportNo:                a.PassportNo,
		DriverLicenseNo:           a.DriverLicenseNo,
		NHIANo:                    a.NHIANo,
		SpouseName:                a.SpouseName,
		SpousePhone:               a.SpousePhone,
		MotherName:                a.MotherName,
		MotherDOB:                 a.MotherDOB,
		MotherPhone:               a.MotherPhone,
		FatherName:                a.FatherName,
		FatherDOB:                 a.FatherDOB,
		FatherPhone:               a.FatherPhone,
		ChildrenCount:             a.ChildrenCount,
		IsExecutive:               a.IsExecutive,
		ExecutiveNationalPosition: a.ExecutiveNationalPosition,
		ExecutiveRegionalPosition: a.ExecutiveRegionalPosition,
		ExecutiveZonalPosition:    a.ExecutiveZonalPosition,
		MembershipCategory:        a.MembershipCategory,
		EducationLevel:            a.EducationLevel,
		TradeType:                 a.TradeType,
		ShopName:                  a.ShopName,
		ShopLocation:              a.ShopLocation,
		MembershipDuration:        a.MembershipDuration,
		WorkersCount:              a.WorkersCount,
		Signature:                 a.Signature,
		DeclarationAccepted:       a.DeclarationAccepted,
		DeclarationDate:           a.DeclarationDate,
		OurRef:                    a.OurRef,
		YourRef:                   a.YourRef,
		NextOfKin: members.NextOfKinDTO{
			Name:         a.NextOfKinName,
			Relationship: a.NextOfKinRelationship,
			Phone:        a.NextOfKinPhone,
			Photo:        nokPhoto,
		},
	}
}

func ToApplicationDTOList(list []Application) []ApplicationResponseDTO {
	res := make([]ApplicationResponseDTO, len(list))
	for i := range list {
		res[i] = ToApplicationDTO(&list[i])
	}
	return res
}
