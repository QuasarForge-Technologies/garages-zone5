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

// ChangePasswordDTO lets a signed-in user replace their own password.
type ChangePasswordDTO struct {
	CurrentPassword string `json:"currentPassword" binding:"required"`
	NewPassword     string `json:"newPassword" binding:"required,min=12,max=128"`
}
