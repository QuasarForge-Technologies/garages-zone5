package workshops

type WorkshopDTO struct {
	ID             string `json:"id"`
	Name           string `json:"name"`
	Location       string `json:"location"`
	Services       string `json:"services"`
	Specialization string `json:"specialization"`
	LandSize       string `json:"landSize"`
	YearAllocated  string `json:"yearAllocated"`
	Capacity       int    `json:"capacity"`
	ContactPerson  string `json:"contactPerson"`
	ContactPhone   string `json:"contactPhone"`
	Status         string `json:"status"`
}

type CreateWorkshopDTO struct {
	Name           string `json:"name" binding:"required"`
	Location       string `json:"location" binding:"required"`
	Services       string `json:"services"`
	Specialization string `json:"specialization"`
	LandSize       string `json:"landSize"`
	YearAllocated  string `json:"yearAllocated"`
	Capacity       int    `json:"capacity"`
	ContactPerson  string `json:"contactPerson"`
	ContactPhone   string `json:"contactPhone"`
	Status         string `json:"status"`
}

type UpdateWorkshopDTO struct {
	Name           string `json:"name"`
	Location       string `json:"location"`
	Services       string `json:"services"`
	Specialization string `json:"specialization"`
	LandSize       string `json:"landSize"`
	YearAllocated  string `json:"yearAllocated"`
	Capacity       int    `json:"capacity"`
	ContactPerson  string `json:"contactPerson"`
	ContactPhone   string `json:"contactPhone"`
	Status         string `json:"status"`
}

func ToWorkshopDTO(w *Workshop) WorkshopDTO {
	return WorkshopDTO{
		ID:             w.ID,
		Name:           w.Name,
		Location:       w.Location,
		Services:       w.Services,
		Specialization: w.Specialization,
		LandSize:       w.LandSize,
		YearAllocated:  w.YearAllocated,
		Capacity:       w.Capacity,
		ContactPerson:  w.ContactPerson,
		ContactPhone:   w.ContactPhone,
		Status:         w.Status,
	}
}

func ToWorkshopDTOList(list []Workshop) []WorkshopDTO {
	res := make([]WorkshopDTO, len(list))
	for i := range list {
		res[i] = ToWorkshopDTO(&list[i])
	}
	return res
}
