package handler

import (
	"expenseapp/service"

	"github.com/gofiber/fiber/v3"
)

type CategoryHandler struct {
	svc *service.CategoryService
}

func NewCategoryHandler(svc *service.CategoryService) *CategoryHandler {
	return &CategoryHandler{svc: svc}
}

func (h *CategoryHandler) List(c fiber.Ctx) error {
	cats, err := h.svc.List(c.Context())
	if err != nil {
		return err // บทที่ 4 จะเปลี่ยนเป็น error รูปแบบกลาง
	}
	return c.JSON(cats)
}
