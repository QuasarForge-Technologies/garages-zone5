package activity

import (
	"context"
	"fmt"
	"math/rand"
	"time"
)

type Service interface {
	GetRecent(ctx context.Context, limit int) ([]ActivityDTO, error)
	Log(ctx context.Context, input CreateActivityDTO) (*ActivityDTO, error)
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) GetRecent(ctx context.Context, limit int) ([]ActivityDTO, error) {
	list, err := s.repo.FindRecent(ctx, limit)
	if err != nil {
		return nil, err
	}
	return ToActivityDTOList(list), nil
}

func (s *service) Log(ctx context.Context, input CreateActivityDTO) (*ActivityDTO, error) {
	id := fmt.Sprintf("ACT-%d%03d", time.Now().Unix()%100000, rand.Intn(1000))
	date := input.Date
	if date == "" {
		date = time.Now().Format("2006-01-02")
	}

	a := &Activity{
		ID:          id,
		Label:       input.Label,
		Description: input.Description,
		Date:        date,
	}

	if err := s.repo.Create(ctx, a); err != nil {
		return nil, err
	}

	dto := ToActivityDTO(a)
	return &dto, nil
}
