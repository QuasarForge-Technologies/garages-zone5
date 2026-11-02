package applications

import (
	"context"
	"fmt"
	"math/rand"
	"time"

	"garages-zone5-backend/internal/modules/members"
	appErrors "garages-zone5-backend/internal/platform/errors"
)

type Service interface {
	GetAll(ctx context.Context) ([]ApplicationResponseDTO, error)
	GetByID(ctx context.Context, id string) (*ApplicationResponseDTO, error)
	Create(ctx context.Context, input CreateApplicationDTO) (*ApplicationResponseDTO, error)
	Review(ctx context.Context, id string, input ReviewApplicationDTO) (*ApplicationResponseDTO, error)
	Delete(ctx context.Context, id string) error
}

type service struct {
	repo       Repository
	memberServ members.Service
}

func NewService(repo Repository, memberServ members.Service) Service {
	return &service{repo: repo, memberServ: memberServ}
}

func (s *service) GetAll(ctx context.Context) ([]ApplicationResponseDTO, error) {
	list, err := s.repo.FindAll(ctx)
	if err != nil {
		return nil, err
	}
	return ToApplicationDTOList(list), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*ApplicationResponseDTO, error) {
	a, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if a == nil {
		return nil, appErrors.NewNotFoundError("application not found")
	}
	dto := ToApplicationDTO(a)
	return &dto, nil
}

func (s *service) Create(ctx context.Context, input CreateApplicationDTO) (*ApplicationResponseDTO, error) {
	id := fmt.Sprintf("APP-%d%03d", time.Now().Unix()%100000, rand.Intn(1000))
	submitted := time.Now().Format("2006-01-02")

	var nokName, nokRel, nokPhone string
	if input.NextOfKin != nil {
		nokName = input.NextOfKin.Name
		nokRel = input.NextOfKin.Relationship
		nokPhone = input.NextOfKin.Phone
	}

	app := &Application{
		ID:                    id,
		Applicant:             input.Applicant,
		Phone:                 input.Phone,
		Email:                 input.Email,
		WorkshopID:            input.WorkshopID,
		Chapter:               input.Chapter,
		Specialization:        input.Specialization,
		Status:                "Pending review",
		Submitted:             submitted,
		NextOfKinName:         nokName,
		NextOfKinRelationship: nokRel,
		NextOfKinPhone:        nokPhone,
	}

	if err := s.repo.Create(ctx, app); err != nil {
		return nil, err
	}

	dto := ToApplicationDTO(app)
	return &dto, nil
}

func (s *service) Review(ctx context.Context, id string, input ReviewApplicationDTO) (*ApplicationResponseDTO, error) {
	app, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if app == nil {
		return nil, appErrors.NewNotFoundError("application not found")
	}

	today := time.Now().Format("2006-01-02")
	app.Status = input.Status
	app.DecisionDate = today
	app.DecisionReason = input.Reason

	if input.Status == "Approved" && app.MemberID == "" {
		// Automatically register as a member
		newMember, err := s.memberServ.Create(ctx, members.CreateMemberDTO{
			Name:           app.Applicant,
			Phone:          app.Phone,
			Email:          app.Email,
			WorkshopID:     app.WorkshopID,
			Chapter:        app.Chapter,
			Specialization: app.Specialization,
			Joined:         today,
			Status:         "Active",
			NextOfKin: &members.NextOfKinDTO{
				Name:         app.NextOfKinName,
				Relationship: app.NextOfKinRelationship,
				Phone:        app.NextOfKinPhone,
			},
		})
		if err == nil && newMember != nil {
			app.MemberID = newMember.ID
		}
	}

	if err := s.repo.Update(ctx, app); err != nil {
		return nil, err
	}

	dto := ToApplicationDTO(app)
	return &dto, nil
}

func (s *service) Delete(ctx context.Context, id string) error {
	app, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if app == nil {
		return appErrors.NewNotFoundError("application not found")
	}

	return s.repo.Delete(ctx, id)
}
