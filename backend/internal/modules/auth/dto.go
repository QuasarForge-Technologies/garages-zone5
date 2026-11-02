package auth

import "garages-zone5-backend/internal/modules/users"

type LoginDTO struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type RegisterDTO struct {
	Name     string `json:"name" binding:"required,min=2,max=100"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
	Role     string `json:"role" binding:"omitempty,oneof=Admin Executive Staff Member"`
}

type AuthResponseDTO struct {
	Token string                `json:"token"`
	User  users.UserResponseDTO `json:"user"`
}
