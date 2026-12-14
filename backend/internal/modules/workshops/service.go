package workshops

import (
	"context"
	"fmt"
	"math/rand"
	"time"

	appErrors "garages-zone5-backend/internal/platform/errors"
)

type Service interface {
	GetAll(ctx context.Context) ([]WorkshopDTO, error)
	GetByID(ctx context.Context, id string) (*WorkshopDTO, error)
	Create(ctx context.Context, input CreateWorkshopDTO) (*WorkshopDTO, error)
	Update(ctx context.Context, id string, input UpdateWorkshopDTO) (*WorkshopDTO, error)
	Delete(ctx context.Context, id string) error
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) GetAll(ctx context.Context) ([]WorkshopDTO, error) {
	list, err := s.repo.FindAll(ctx)
	if err != nil {
		return nil, err
	}
	return ToWorkshopDTOList(list), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*WorkshopDTO, error) {
	w, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if w == nil {
		return nil, appErrors.NewNotFoundError("workshop not found")
	}
	dto := ToWorkshopDTO(w)
	return &dto, nil
}

func (s *service) Create(ctx context.Context, input CreateWorkshopDTO) (*WorkshopDTO, error) {
	id := fmt.Sprintf("SHOP-%d%03d", time.Now().Unix()%100000, rand.Intn(1000))
	status := input.Status
	if status == "" {
		status = "Active"
	}
	capacity := input.Capacity
	if capacity <= 0 {
		capacity = 10
	}

	w := &Workshop{
		ID:             id,
		Name:           input.Name,
		Location:       input.Location,
		Services:       input.Services,
		Specialization: input.Specialization,
		LandSize:       input.LandSize,
		YearAllocated:  input.YearAllocated,
		Capacity:       capacity,
		ContactPerson:  input.ContactPerson,
		ContactPhone:   input.ContactPhone,
		Status:         status,
	}

	if err := s.repo.Create(ctx, w); err != nil {
		return nil, err
	}

	dto := ToWorkshopDTO(w)
	return &dto, nil
}

func (s *service) Update(ctx context.Context, id string, input UpdateWorkshopDTO) (*WorkshopDTO, error) {
	w, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if w == nil {
		return nil, appErrors.NewNotFoundError("workshop not found")
	}

	if input.Name != "" {
		w.Name = input.Name
	}
	if input.Location != "" {
		w.Location = input.Location
	}
	if input.Services != "" {
		w.Services = input.Services
	}
	if input.Specialization != "" {
		w.Specialization = input.Specialization
	}
	if input.LandSize != "" {
		w.LandSize = input.LandSize
	}
	if input.YearAllocated != "" {
		w.YearAllocated = input.YearAllocated
	}
	if input.Capacity > 0 {
		w.Capacity = input.Capacity
	}
	if input.ContactPerson != "" {
		w.ContactPerson = input.ContactPerson
	}
	if input.ContactPhone != "" {
		w.ContactPhone = input.ContactPhone
	}
	if input.Status != "" {
		w.Status = input.Status
	}

	if err := s.repo.Update(ctx, w); err != nil {
		return nil, err
	}

	dto := ToWorkshopDTO(w)
	return &dto, nil
}

func (s *service) Delete(ctx context.Context, id string) error {
	w, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if w == nil {
		return appErrors.NewNotFoundError("workshop not found")
	}

	return s.repo.Delete(ctx, id)
}
