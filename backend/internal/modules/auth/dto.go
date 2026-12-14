package auth

import "garages-zone5-backend/internal/modules/users"

type LoginDTO struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type AuthResponseDTO struct {
	Token string                `json:"token"`
	User  users.UserResponseDTO `json:"user"`
}
