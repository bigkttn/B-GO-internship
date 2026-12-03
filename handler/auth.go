// คนเฝ้าประตู
package handler

import (
	"errors"
	"strconv"

	"expenseapp/domain"
	"expenseapp/service"

	"github.com/gofiber/fiber/v3"
)

const userKey = "user"

func Auth(users *service.UserService) fiber.Handler {
	return func(c fiber.Ctx) error {
		id, err := strconv.ParseUint(c.Get("X-User-ID"), 10, 64)
		if err != nil || id == 0 {
			return writeError(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "ต้องส่ง X-User-ID เป็นตัวเลขที่มากกว่า 0")
		}

		user, err := users.GetByID(c.Context(), uint(id))
		if errors.Is(err, domain.ErrNotFound) {
			return writeError(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "ไม่พบผู้ใช้")
		}
		if err != nil {
			return err
		}

		c.Locals(userKey, *user)
		return c.Next()
	}
}

func currentUser(c fiber.Ctx) domain.User {
	return fiber.Locals[domain.User](c, userKey)
}
