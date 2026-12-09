// คนเฝ้าประตู
package handler

import (
	"errors"
	"strconv"

	"expenseapp/domain"
	"expenseapp/service"

	"github.com/gofiber/fiber/v3"
)

// userKey คือชื่อช่องใน c.Locals ที่ใช้เก็บผู้ใช้ของ request นี้
const userKey = "user"

// Auth คือคนเฝ้าประตู: หาผู้ใช้จาก header X-User-ID ก่อนให้ request เข้าไปถึง handler
func Auth(users *service.UserService) fiber.Handler {
	return func(c fiber.Ctx) error {
		// ไม่ส่งมา ไม่ใช่ตัวเลข ติดลบ หรือเป็น 0 = 401
		id, err := strconv.ParseUint(c.Get("X-User-ID"), 10, 64)
		if err != nil || id == 0 {
			return writeError(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "ต้องส่ง X-User-ID เป็นตัวเลขที่มากกว่า 0")
		}

		user, err := users.GetByID(c.Context(), uint(id))
		if errors.Is(err, domain.ErrNotFound) {
			return writeError(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "ไม่พบผู้ใช้")
		}
		if err != nil {
			return err // error อื่น เช่น DB ล่ม ให้ ErrorHandler ตอบ 500
		}

		c.Locals(userKey, *user) // เก็บผู้ใช้ไว้ให้ handler ถัดไปหยิบ
		return c.Next()          // ผ่านประตู ไปต่อที่ handler
	}
}

// currentUser หยิบผู้ใช้ที่ Auth เก็บไว้ (ใช้ได้เฉพาะ route ที่ผ่าน Auth)
func currentUser(c fiber.Ctx) domain.User {
	return fiber.Locals[domain.User](c, userKey)
}
