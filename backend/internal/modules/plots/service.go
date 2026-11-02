package plots

import (
	"context"
	"strings"
	"time"

	appErrors "garages-zone5-backend/internal/platform/errors"
)

type Service interface {
	GetAll(ctx context.Context) ([]PlotDTO, error)
	GetByID(ctx context.Context, id string) (*PlotDTO, error)
	Create(ctx context.Context, input CreatePlotDTO) (*PlotDTO, error)
	Update(ctx context.Context, id string, input UpdatePlotDTO) (*PlotDTO, error)
	Allocate(ctx context.Context, id string, memberID string) (*PlotDTO, error)
	MarkOwned(ctx context.Context, id string) (*PlotDTO, error)
	Delete(ctx context.Context, id string) error
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) GetAll(ctx context.Context) ([]PlotDTO, error) {
	list, err := s.repo.FindAll(ctx)
	if err != nil {
		return nil, err
	}
	return ToPlotDTOList(list), nil
}

func (s *service) GetByID(ctx context.Context, id string) (*PlotDTO, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if p == nil {
		return nil, appErrors.NewNotFoundError("plot not found")
	}
	dto := ToPlotDTO(p)
	return &dto, nil
}

func (s *service) Create(ctx context.Context, input CreatePlotDTO) (*PlotDTO, error) {
	id := strings.ToUpper(strings.TrimSpace(input.ID))
	existing, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if existing != nil {
		return nil, appErrors.NewBadRequestError("plot reference already exists")
	}

	p := &Plot{
		ID:         id,
		Location:   input.Location,
		Zone:       input.Zone,
		Dimensions: input.Dimensions,
		Status:     "Available",
	}

	if err := s.repo.Create(ctx, p); err != nil {
		return nil, err
	}

	dto := ToPlotDTO(p)
	return &dto, nil
}

func (s *service) Update(ctx context.Context, id string, input UpdatePlotDTO) (*PlotDTO, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if p == nil {
		return nil, appErrors.NewNotFoundError("plot not found")
	}

	if input.Location != "" {
		p.Location = input.Location
	}
	if input.Zone != "" {
		p.Zone = input.Zone
	}
	if input.Dimensions != "" {
		p.Dimensions = input.Dimensions
	}
	if input.Status != "" {
		p.Status = input.Status
	}

	if err := s.repo.Update(ctx, p); err != nil {
		return nil, err
	}

	dto := ToPlotDTO(p)
	return &dto, nil
}

func (s *service) Allocate(ctx context.Context, id string, memberID string) (*PlotDTO, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if p == nil {
		return nil, appErrors.NewNotFoundError("plot not found")
	}
	if p.Status != "Available" {
		return nil, appErrors.NewBadRequestError("plot is not available for allocation")
	}

	p.Status = "Allocated"
	p.MemberID = memberID
	p.AllocatedOn = time.Now().Format("2006-01-02")

	if err := s.repo.Update(ctx, p); err != nil {
		return nil, err
	}

	dto := ToPlotDTO(p)
	return &dto, nil
}

func (s *service) MarkOwned(ctx context.Context, id string) (*PlotDTO, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if p == nil {
		return nil, appErrors.NewNotFoundError("plot not found")
	}
	if p.Status != "Allocated" {
		return nil, appErrors.NewBadRequestError("only an allocated plot can be marked as owned")
	}

	p.Status = "Owned"
	if err := s.repo.Update(ctx, p); err != nil {
		return nil, err
	}

	dto := ToPlotDTO(p)
	return &dto, nil
}

func (s *service) Delete(ctx context.Context, id string) error {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if p == nil {
		return appErrors.NewNotFoundError("plot not found")
	}
	if p.Status != "Available" {
		return appErrors.NewBadRequestError("allocated or owned plots cannot be removed from inventory")
	}

	return s.repo.Delete(ctx, id)
}
