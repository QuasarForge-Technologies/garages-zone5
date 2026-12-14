package activity

type ActivityDTO struct {
	ID          string `json:"id"`
	Label       string `json:"label"`
	Description string `json:"description"`
	Date        string `json:"date"`
	Actor       string `json:"actor"`
}

type CreateActivityDTO struct {
	Label       string `json:"label" binding:"required"`
	Description string `json:"description" binding:"required"`
	Date        string `json:"date"`
}

func ToActivityDTO(a *Activity) ActivityDTO {
	return ActivityDTO{
		ID:          a.ID,
		Label:       a.Label,
		Description: a.Description,
		Date:        a.Date,
		Actor:       a.Actor,
	}
}

func ToActivityDTOList(list []Activity) []ActivityDTO {
	res := make([]ActivityDTO, len(list))
	for i := range list {
		res[i] = ToActivityDTO(&list[i])
	}
	return res
}
