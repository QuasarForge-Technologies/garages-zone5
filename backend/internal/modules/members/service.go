package members

import (
	"context"
	"fmt"
	"math/rand"
	"time"

	appErrors "garages-zone5-backend/internal/platform/errors"
)

type Service interface {
	GetAll(ctx context.Context) ([]MemberResponseDTO, error)
	GetByID(ctx context.Context, id string) (*MemberResponseDTO, error)
	Create(ctx context.Context, input CreateMemberDTO) (*MemberResponseDTO, error)
	Update(ctx context.Context, id string, input UpdateMemberDTO) (*MemberResponseDTO, error)
	Delete(ctx context.Context, id string) error
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) GetAll(ctx context.Context) ([]MemberResponseDTO, error) {
	members, err := s.repo.FindAll(ctx)
	if err != nil {
		return nil, err
	}
	return ToMemberDTOList(members), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*MemberResponseDTO, error) {
	m, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if m == nil {
		return nil, appErrors.NewNotFoundError("member not found")
	}
	dto := ToMemberDTO(m)
	return &dto, nil
}

func (s *service) Create(ctx context.Context, input CreateMemberDTO) (*MemberResponseDTO, error) {
	count, _ := s.repo.Count(ctx)
	year := time.Now().Year()
	serial := count + 1
	memberNo := fmt.Sprintf("GNAG-Z5-%d-%04d", year, serial)

	// ensure unique memberNo
	for {
		existing, _ := s.repo.FindByMemberNo(ctx, memberNo)
		if existing == nil {
			break
		}
		serial++
		memberNo = fmt.Sprintf("GNAG-Z5-%d-%04d", year, serial)
	}

	id := fmt.Sprintf("MEM-%d%03d", time.Now().Unix()%100000, rand.Intn(1000))
	joined := input.Joined
	if joined == "" {
		joined = time.Now().Format("2006-01-02")
	}
	status := input.Status
	if status == "" {
		status = "Active"
	}

	var nokName, nokRel, nokPhone, nokPhoto string
	if input.NextOfKin != nil {
		nokName = input.NextOfKin.Name
		nokRel = input.NextOfKin.Relationship
		nokPhone = input.NextOfKin.Phone
		nokPhoto = input.NextOfKin.Photo
	}

	m := &Member{
		ID:                    id,
		MemberNo:              memberNo,
		Name:                  input.Name,
		Phone:                 input.Phone,
		Email:                 input.Email,
		WorkshopID:            input.WorkshopID,
		Chapter:               input.Chapter,
		Specialization:        input.Specialization,
		Joined:                joined,
		Status:                status,
		Photo:                 input.Photo,
		NextOfKinName:         nokName,
		NextOfKinRelationship: nokRel,
		NextOfKinPhone:        nokPhone,
		NextOfKinPhoto:        nokPhoto,
	}

	if err := s.repo.Create(ctx, m); err != nil {
		return nil, err
	}

	dto := ToMemberDTO(m)
	return &dto, nil
}

func (s *service) Update(ctx context.Context, id string, input UpdateMemberDTO) (*MemberResponseDTO, error) {
	m, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if m == nil {
		return nil, appErrors.NewNotFoundError("member not found")
	}

	if input.Name != "" {
		m.Name = input.Name
	}
	if input.Phone != "" {
		m.Phone = input.Phone
	}
	if input.Email != "" {
		m.Email = input.Email
	}
	if input.WorkshopID != "" {
		m.WorkshopID = input.WorkshopID
	}
	if input.Chapter != "" {
		m.Chapter = input.Chapter
	}
	if input.Specialization != "" {
		m.Specialization = input.Specialization
	}
	if input.Status != "" {
		m.Status = input.Status
	}
	if input.Joined != "" {
		m.Joined = input.Joined
	}
	if input.Photo != "" {
		m.Photo = input.Photo
	}
	if input.NextOfKin != nil {
		m.NextOfKinName = input.NextOfKin.Name
		m.NextOfKinRelationship = input.NextOfKin.Relationship
		m.NextOfKinPhone = input.NextOfKin.Phone
		if input.NextOfKin.Photo != "" {
			m.NextOfKinPhoto = input.NextOfKin.Photo
		}
	}

	if err := s.repo.Update(ctx, m); err != nil {
		return nil, err
	}

	dto := ToMemberDTO(m)
	return &dto, nil
}

func (s *service) Delete(ctx context.Context, id string) error {
	m, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if m == nil {
		return appErrors.NewNotFoundError("member not found")
	}

	return s.repo.Delete(ctx, id)
}
