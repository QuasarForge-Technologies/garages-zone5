package members

import (
	"context"
	"fmt"
	"math/rand"
	"strings"
	"time"

	appErrors "garages-zone5-backend/internal/platform/errors"
)

type Service interface {
	GetAll(ctx context.Context) ([]MemberResponseDTO, error)
	GetByID(ctx context.Context, id string) (*MemberResponseDTO, error)
	// Create records a member. Only the Chairman's entries are active straight away;
	// everyone else's wait for the Chairman's approval.
	Create(ctx context.Context, input CreateMemberDTO, actorRole string) (*MemberResponseDTO, error)
	Update(ctx context.Context, id string, input UpdateMemberDTO, actorRole string) (*MemberResponseDTO, error)
	Approve(ctx context.Context, id string) (*MemberResponseDTO, error)
	Reject(ctx context.Context, id string) (*MemberResponseDTO, error)
	Return(ctx context.Context, id, note string) (*MemberResponseDTO, error)
	Resubmit(ctx context.Context, id string) (*MemberResponseDTO, error)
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

func (s *service) Create(ctx context.Context, input CreateMemberDTO, actorRole string) (*MemberResponseDTO, error) {
	// Membership IDs read GNAG/GAR-Z5-NNNN; the first member is GNAG/GAR-Z5-0000.
	count, _ := s.repo.Count(ctx)
	serial := count
	memberNo := fmt.Sprintf("GNAG/GAR-Z5-%04d", serial)

	// ensure unique memberNo
	for {
		existing, _ := s.repo.FindByMemberNo(ctx, memberNo)
		if existing == nil {
			break
		}
		serial++
		memberNo = fmt.Sprintf("GNAG/GAR-Z5-%04d", serial)
	}

	id := fmt.Sprintf("MEM-%d%03d", time.Now().Unix()%100000, rand.Intn(1000))
	joined := input.Joined
	if joined == "" {
		joined = time.Now().Format("2006-01-02")
	}
	status := StatusAwaitingApproval
	if actorRole == RoleChairman {
		status = StatusActive
		if input.Status != "" {
			status = input.Status
		}
	}

	var nokName, nokRel, nokPhone, nokPhoto string
	if input.NextOfKin != nil {
		nokName = input.NextOfKin.Name
		nokRel = input.NextOfKin.Relationship
		nokPhone = input.NextOfKin.Phone
		nokPhoto = input.NextOfKin.Photo
	}

	category := strings.TrimSpace(input.MembershipCategory)
	if category == "" {
		category = CategoryMaster
	}
	if !ValidCategory(category) {
		return nil, appErrors.NewBadRequestError("membership category must be Master, Apprentice or Associate Member")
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
		MembershipCategory:    category,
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

func (s *service) Update(ctx context.Context, id string, input UpdateMemberDTO, actorRole string) (*MemberResponseDTO, error) {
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
	if input.MembershipCategory != "" {
		category := strings.TrimSpace(input.MembershipCategory)
		if !ValidCategory(category) {
			return nil, appErrors.NewBadRequestError("membership category must be Master, Apprentice or Associate Member")
		}
		m.MembershipCategory = category
	}
	// Only the Chairman can change a member's status. Other roles must go through approval.
	if input.Status != "" && actorRole == RoleChairman && input.Status != StatusAwaitingApproval {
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

// Approve activates a member who is awaiting approval.
func (s *service) Approve(ctx context.Context, id string) (*MemberResponseDTO, error) {
	return s.decide(ctx, id, StatusActive)
}

// Return sends a member back to the secretary with the Chairman's note.
func (s *service) Return(ctx context.Context, id, note string) (*MemberResponseDTO, error) {
	m, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if m == nil {
		return nil, appErrors.NewNotFoundError("member not found")
	}
	if m.Status != StatusAwaitingApproval {
		return nil, appErrors.NewBadRequestError("only members awaiting approval can be returned")
	}
	m.Status = StatusCorrection
	m.ReviewNote = strings.TrimSpace(note)
	if err := s.repo.Update(ctx, m); err != nil {
		return nil, err
	}
	dto := ToMemberDTO(m)
	return &dto, nil
}

// Resubmit sends a corrected member back to the Chairman for approval.
func (s *service) Resubmit(ctx context.Context, id string) (*MemberResponseDTO, error) {
	m, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if m == nil {
		return nil, appErrors.NewNotFoundError("member not found")
	}
	if m.Status != StatusCorrection {
		return nil, appErrors.NewBadRequestError("only members returned for correction can be resubmitted")
	}
	m.Status = StatusAwaitingApproval
	m.ReviewNote = ""
	m.CreatedAt = time.Now() // waiting time counts from the resubmission
	if err := s.repo.Update(ctx, m); err != nil {
		return nil, err
	}
	dto := ToMemberDTO(m)
	return &dto, nil
}

// Reject keeps the record for audit but marks it rejected.
func (s *service) Reject(ctx context.Context, id string) (*MemberResponseDTO, error) {
	return s.decide(ctx, id, StatusRejected)
}

func (s *service) decide(ctx context.Context, id, status string) (*MemberResponseDTO, error) {
	m, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if m == nil {
		return nil, appErrors.NewNotFoundError("member not found")
	}
	if m.Status != StatusAwaitingApproval {
		return nil, appErrors.NewBadRequestError("this member is not awaiting approval")
	}
	m.Status = status
	m.ReviewNote = ""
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
