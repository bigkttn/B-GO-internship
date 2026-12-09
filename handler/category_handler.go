package handler

import (
	"expenseapp/service"

	"github.com/gofiber/fiber/v3"
)

// CategoryHandler รับ request เรื่องหมวดค่าใช้จ่าย แล้วส่งต่อให้ service
type CategoryHandler struct {
	svc *service.CategoryService
}

// NewCategoryHandler สร้าง handler โดยรับ service มาจาก main.go
func NewCategoryHandler(svc *service.CategoryService) *CategoryHandler {
	return &CategoryHandler{svc: svc}
}

// List ตอบหมวดค่าใช้จ่ายทั้งหมดเป็น JSON (GET /api/v1/categories)
func (h *CategoryHandler) List(c fiber.Ctx) error {
	cats, err := h.svc.List(c.Context())
	if err != nil {
		return err // ErrorHandler จะแปลงเป็น 500 รูปแบบกลาง
	}
	return c.JSON(cats)
}
