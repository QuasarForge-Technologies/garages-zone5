package users

import "time"

type CreateUserDTO struct {
	Name     string `json:"name" binding:"required,min=2,max=100"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
	Role     string `json:"role" binding:"omitempty,oneof=Admin Chairman Secretary Executive Staff Member"`
	Status   string `json:"status" binding:"omitempty,oneof=Active Inactive"`
}

type UpdateUserDTO struct {
	Name     string `json:"name" binding:"omitempty,min=2,max=100"`
	Email    string `json:"email" binding:"omitempty,email"`
	Password string `json:"password" binding:"omitempty,min=6"`
	Role     string `json:"role" binding:"omitempty,oneof=Admin Chairman Secretary Executive Staff Member"`
	Status   string `json:"status" binding:"omitempty,oneof=Active Inactive"`
}

type UserResponseDTO struct {
	ID        uint      `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Role      string    `json:"role"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

func ToUserResponseDTO(u *User) UserResponseDTO {
	return UserResponseDTO{
		ID:        u.ID,
		Name:      u.Name,
		Email:     u.Email,
		Role:      u.Role,
		Status:    u.Status,
		CreatedAt: u.CreatedAt,
		UpdatedAt: u.UpdatedAt,
	}
}

func ToUserResponseDTOList(users []User) []UserResponseDTO {
	result := make([]UserResponseDTO, len(users))
	for i, u := range users {
		result[i] = ToUserResponseDTO(&u)
	}
	return result
}
