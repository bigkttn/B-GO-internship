package handler

import (
	"github.com/gofiber/fiber/v3"
)

func Me(c fiber.Ctx) error {
	return c.JSON(currentUser(c))
}
