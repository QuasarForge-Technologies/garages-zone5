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
	Allocate(ctx context.Context, id string, memberID string, actor Actor) (*PlotDTO, error)
	MarkOwned(ctx context.Context, id string, actor Actor) (*PlotDTO, error)
	Approve(ctx context.Context, id string) (*PlotDTO, error)
	Reject(ctx context.Context, id string) (*PlotDTO, error)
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
	// Status is never set from here. It changes only through allocation and approval,
	// so no plot can be marked allocated or owned without a member and a decision.

	if err := s.repo.Update(ctx, p); err != nil {
		return nil, err
	}

	dto := ToPlotDTO(p)
	return &dto, nil
}

// Actor is the signed-in user making a plot change.
type Actor struct {
	Role string
	Name string
}

func (a Actor) isChairman() bool { return a.Role == "Chairman" }

// Allocate gives a plot to a member. The Chairman's allocation takes effect at once; anyone
// else's is recorded as a request for the Chairman to approve. Each write is conditional on
// the plot still being Available with no pending request, so a plot cannot end up with two members.
func (s *service) Allocate(ctx context.Context, id string, memberID string, actor Actor) (*PlotDTO, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if p == nil {
		return nil, appErrors.NewNotFoundError("plot not found")
	}

	if actor.isChairman() {
		ok, err := s.repo.Transition(ctx, id, "status = ? AND pending_action = ?", []any{"Available", ""}, map[string]any{
			"status":            "Allocated",
			"member_id":         memberID,
			"allocated_on":      time.Now().Format("2006-01-02"),
			"pending_action":    "",
			"pending_member_id": "",
			"requested_by":      "",
		})
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, appErrors.NewBadRequestError("plot is not available for allocation or already has a pending request")
		}
	} else {
		ok, err := s.repo.Transition(ctx, id, "status = ? AND pending_action = ?", []any{"Available", ""}, map[string]any{
			"pending_action":    "allocate",
			"pending_member_id": memberID,
			"requested_by":      actor.Name,
		})
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, appErrors.NewBadRequestError("plot is not available for allocation or already has a pending request")
		}
	}
	return s.reload(ctx, id)
}

// MarkOwned records that an allocated plot is now owned. Same approval rule as Allocate.
func (s *service) MarkOwned(ctx context.Context, id string, actor Actor) (*PlotDTO, error) {
	if actor.isChairman() {
		ok, err := s.repo.Transition(ctx, id, "status = ? AND pending_action = ?", []any{"Allocated", ""}, map[string]any{"status": "Owned"})
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, appErrors.NewBadRequestError("only an allocated plot with no pending request can be marked as owned")
		}
	} else {
		ok, err := s.repo.Transition(ctx, id, "status = ? AND pending_action = ?", []any{"Allocated", ""}, map[string]any{
			"pending_action": "mark-owned",
			"requested_by":   actor.Name,
		})
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, appErrors.NewBadRequestError("only an allocated plot with no pending request can be marked as owned")
		}
	}
	return s.reload(ctx, id)
}

// Approve applies the pending request on a plot.
func (s *service) Approve(ctx context.Context, id string) (*PlotDTO, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if p == nil {
		return nil, appErrors.NewNotFoundError("plot not found")
	}

	var ok bool
	switch p.PendingAction {
	case "allocate":
		ok, err = s.repo.Transition(ctx, id, "status = ? AND pending_action = ?", []any{"Available", "allocate"}, map[string]any{
			"status":            "Allocated",
			"member_id":         p.PendingMemberID,
			"allocated_on":      time.Now().Format("2006-01-02"),
			"pending_action":    "",
			"pending_member_id": "",
			"requested_by":      "",
		})
	case "mark-owned":
		ok, err = s.repo.Transition(ctx, id, "status = ? AND pending_action = ?", []any{"Allocated", "mark-owned"}, map[string]any{
			"status":         "Owned",
			"pending_action": "",
			"requested_by":   "",
		})
	default:
		return nil, appErrors.NewBadRequestError("this plot has no request awaiting approval")
	}
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, appErrors.NewBadRequestError("the plot changed since this request was made; reject it and request again")
	}
	return s.reload(ctx, id)
}

// Reject discards the pending request and leaves the plot as it was.
func (s *service) Reject(ctx context.Context, id string) (*PlotDTO, error) {
	ok, err := s.repo.Transition(ctx, id, "pending_action <> ?", []any{""}, map[string]any{
		"pending_action":    "",
		"pending_member_id": "",
		"requested_by":      "",
	})
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, appErrors.NewBadRequestError("this plot has no request awaiting approval")
	}
	return s.reload(ctx, id)
}

func (s *service) reload(ctx context.Context, id string) (*PlotDTO, error) {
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
