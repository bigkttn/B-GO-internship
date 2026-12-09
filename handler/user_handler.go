package handler

import (
	"expenseapp/service"

	"github.com/gofiber/fiber/v3"
)

func Me(c fiber.Ctx) error {
	return c.JSON(currentUser(c))
}

// UserHandler รับ request เรื่องผู้ใช้
type UserHandler struct {
	svc *service.UserService
}

func NewUserHandler(svc *service.UserService) *UserHandler {
	return &UserHandler{svc: svc}
}

// List ตอบผู้ใช้ทุกคน (GET /api/v1/users) ไม่ต้องส่ง X-User-ID
func (h *UserHandler) List(c fiber.Ctx) error {
	users, err := h.svc.List(c.Context())
	if err != nil {
		return err
	}
	return c.JSON(users)
}
