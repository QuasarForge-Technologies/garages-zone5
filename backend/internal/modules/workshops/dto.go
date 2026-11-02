package workshops

type WorkshopDTO struct {
	ID             string `json:"id"`
	Name           string `json:"name"`
	Location       string `json:"location"`
	Specialization string `json:"specialization"`
	Capacity       int    `json:"capacity"`
	ContactPerson  string `json:"contactPerson"`
	ContactPhone   string `json:"contactPhone"`
	Status         string `json:"status"`
}

type CreateWorkshopDTO struct {
	Name           string `json:"name" binding:"required"`
	Location       string `json:"location" binding:"required"`
	Specialization string `json:"specialization"`
	Capacity       int    `json:"capacity"`
	ContactPerson  string `json:"contactPerson"`
	ContactPhone   string `json:"contactPhone"`
	Status         string `json:"status"`
}

type UpdateWorkshopDTO struct {
	Name           string `json:"name"`
	Location       string `json:"location"`
	Specialization string `json:"specialization"`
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
		Specialization: w.Specialization,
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
