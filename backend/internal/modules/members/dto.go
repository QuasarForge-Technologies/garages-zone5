package members

type NextOfKinDTO struct {
	Name         string `json:"name"`
	Relationship string `json:"relationship"`
	Phone        string `json:"phone"`
	Photo        string `json:"photo,omitempty"`
}

type MemberResponseDTO struct {
	ID             string       `json:"id"`
	MemberNo       string       `json:"memberNo"`
	Name           string       `json:"name"`
	Phone          string       `json:"phone"`
	Email          string       `json:"email"`
	WorkshopID     string       `json:"workshopId"`
	Chapter        string       `json:"chapter"`
	Specialization string       `json:"specialization"`
	Joined         string       `json:"joined"`
	Status         string       `json:"status"`
	Photo          string       `json:"photo,omitempty"`
	NextOfKin      NextOfKinDTO `json:"nextOfKin"`
}

type CreateMemberDTO struct {
	Name           string        `json:"name" binding:"required"`
	Phone          string        `json:"phone" binding:"required"`
	Email          string        `json:"email"`
	WorkshopID     string        `json:"workshopId"`
	Chapter        string        `json:"chapter"`
	Specialization string        `json:"specialization"`
	Joined         string        `json:"joined"`
	Status         string        `json:"status"`
	Photo          string        `json:"photo"`
	NextOfKin      *NextOfKinDTO `json:"nextOfKin"`
}

type UpdateMemberDTO struct {
	Name           string        `json:"name"`
	Phone          string        `json:"phone"`
	Email          string        `json:"email"`
	WorkshopID     string        `json:"workshopId"`
	Chapter        string        `json:"chapter"`
	Specialization string        `json:"specialization"`
	Joined         string        `json:"joined"`
	Status         string        `json:"status"`
	Photo          string        `json:"photo"`
	NextOfKin      *NextOfKinDTO `json:"nextOfKin"`
}

func ToMemberDTO(m *Member) MemberResponseDTO {
	return MemberResponseDTO{
		ID:             m.ID,
		MemberNo:       m.MemberNo,
		Name:           m.Name,
		Phone:          m.Phone,
		Email:          m.Email,
		WorkshopID:     m.WorkshopID,
		Chapter:        m.Chapter,
		Specialization: m.Specialization,
		Joined:         m.Joined,
		Status:         m.Status,
		Photo:          m.Photo,
		NextOfKin: NextOfKinDTO{
			Name:         m.NextOfKinName,
			Relationship: m.NextOfKinRelationship,
			Phone:        m.NextOfKinPhone,
			Photo:        m.NextOfKinPhoto,
		},
	}
}

func ToMemberDTOList(list []Member) []MemberResponseDTO {
	res := make([]MemberResponseDTO, len(list))
	for i := range list {
		res[i] = ToMemberDTO(&list[i])
	}
	return res
}
