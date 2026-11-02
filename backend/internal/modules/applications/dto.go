package applications

import "garages-zone5-backend/internal/modules/members"

type ApplicationResponseDTO struct {
	ID             string               `json:"id"`
	Applicant      string               `json:"applicant"`
	Phone          string               `json:"phone"`
	Email          string               `json:"email"`
	WorkshopID     string               `json:"workshopId"`
	Chapter        string               `json:"chapter"`
	Specialization string               `json:"specialization"`
	Status         string               `json:"status"`
	Submitted      string               `json:"submitted"`
	DecisionDate   string               `json:"decisionDate,omitempty"`
	DecisionReason string               `json:"decisionReason,omitempty"`
	MemberID       string               `json:"memberId,omitempty"`
	NextOfKin      members.NextOfKinDTO `json:"nextOfKin"`
}

type CreateApplicationDTO struct {
	Applicant      string                `json:"applicant" binding:"required"`
	Phone          string                `json:"phone" binding:"required"`
	Email          string                `json:"email"`
	WorkshopID     string                `json:"workshopId"`
	Chapter        string                `json:"chapter"`
	Specialization string                `json:"specialization"`
	NextOfKin      *members.NextOfKinDTO `json:"nextOfKin"`
}

type ReviewApplicationDTO struct {
	Status string `json:"status" binding:"required,oneof=Approved Rejected"`
	Reason string `json:"reason"`
}

func ToApplicationDTO(a *Application) ApplicationResponseDTO {
	return ApplicationResponseDTO{
		ID:             a.ID,
		Applicant:      a.Applicant,
		Phone:          a.Phone,
		Email:          a.Email,
		WorkshopID:     a.WorkshopID,
		Chapter:        a.Chapter,
		Specialization: a.Specialization,
		Status:         a.Status,
		Submitted:      a.Submitted,
		DecisionDate:   a.DecisionDate,
		DecisionReason: a.DecisionReason,
		MemberID:       a.MemberID,
		NextOfKin: members.NextOfKinDTO{
			Name:         a.NextOfKinName,
			Relationship: a.NextOfKinRelationship,
			Phone:        a.NextOfKinPhone,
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
