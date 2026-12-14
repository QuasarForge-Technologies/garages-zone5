package plots

type PlotDTO struct {
	ID          string `json:"id"`
	Location    string `json:"location"`
	Zone        string `json:"zone"`
	Dimensions  string `json:"dimensions"`
	Status      string `json:"status"`
	MemberID    string `json:"memberId"`
	AllocatedOn string `json:"allocatedOn"`
	// PendingAction is "allocate" or "mark-owned" while a request waits for the chairman.
	PendingAction   string `json:"pendingAction"`
	PendingMemberID string `json:"pendingMemberId"`
	RequestedBy     string `json:"requestedBy"`
}

type CreatePlotDTO struct {
	ID         string `json:"id" binding:"required"`
	Location   string `json:"location" binding:"required"`
	Zone       string `json:"zone"`
	Dimensions string `json:"dimensions"`
}

type UpdatePlotDTO struct {
	Location   string `json:"location"`
	Zone       string `json:"zone"`
	Dimensions string `json:"dimensions"`
	Status     string `json:"status"`
}

type AllocatePlotDTO struct {
	MemberID string `json:"memberId" binding:"required"`
}

func ToPlotDTO(p *Plot) PlotDTO {
	return PlotDTO{
		ID:              p.ID,
		Location:        p.Location,
		Zone:            p.Zone,
		Dimensions:      p.Dimensions,
		Status:          p.Status,
		MemberID:        p.MemberID,
		AllocatedOn:     p.AllocatedOn,
		PendingAction:   p.PendingAction,
		PendingMemberID: p.PendingMemberID,
		RequestedBy:     p.RequestedBy,
	}
}

func ToPlotDTOList(list []Plot) []PlotDTO {
	res := make([]PlotDTO, len(list))
	for i := range list {
		res[i] = ToPlotDTO(&list[i])
	}
	return res
}
