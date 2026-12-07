// (รูปแบบ error กลาง)
package handler

import (
	"errors"
	"log"

	"expenseapp/domain"

	"github.com/gofiber/fiber/v3"
)

type ErrorBody struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

type ErrorResponse struct {
	Error ErrorBody `json:"error"`
}

func writeError(c fiber.Ctx, status int, code, message string) error {
	return c.Status(status).JSON(ErrorResponse{Error: ErrorBody{Code: code, Message: message}})
}

func writeValidationError(c fiber.Ctx, message string) error {
	return writeError(c, fiber.StatusBadRequest, "VALIDATION_ERROR", message)
}

// ตัวแปล error จาก service เป็น HTTP
func writeServiceError(c fiber.Ctx, err error) error {
	switch {
	case errors.Is(err, domain.ErrNotFound):
		return writeError(c, fiber.StatusNotFound, "NOT_FOUND", "ไม่พบข้อมูลที่ระบุ")
	case errors.Is(err, domain.ErrForbidden):
		return writeError(c, fiber.StatusForbidden, "FORBIDDEN", "ไม่มีสิทธิ์ทำรายการนี้")
	case errors.Is(err, domain.ErrSelfApproval):
		return writeError(c, fiber.StatusForbidden, "SELF_APPROVAL", "ห้ามดำเนินการกับใบเบิกของตัวเอง")
	case errors.Is(err, domain.ErrInvalidStatus):
		return writeError(c, fiber.StatusConflict, "INVALID_STATUS", "สถานะใบเบิกไม่อนุญาตให้ทำรายการนี้")
	case errors.Is(err, domain.ErrEmptyClaim):
		return writeError(c, fiber.StatusConflict, "EMPTY_CLAIM", "ใบเบิกต้องมีอย่างน้อย 1 รายการก่อนส่ง")
	case errors.Is(err, domain.ErrCategoryNotFound):
		return writeError(c, fiber.StatusNotFound, "CATEGORY_NOT_FOUND", "ไม่พบหมวดค่าใช้จ่ายที่ระบุ")
	case errors.Is(err, domain.ErrTotalTooLarge):
		return writeError(c, fiber.StatusConflict, "TOTAL_TOO_LARGE", "ยอดรวมของใบเบิกต้องไม่เกิน 9999999999.99")
	default: //error ที่ไม่รู้จัก เช่น DB ล่ม ไม่ควรเดาว่าเป็น 4xx ให้ส่งต่อไปเป็น 500
		return err
	}
}

// ตาข่ายผืนสุดท้าย
func ErrorHandler(c fiber.Ctx, err error) error {
	var fe *fiber.Error
	if errors.As(err, &fe) {
		switch fe.Code {
		case fiber.StatusNotFound:
			return writeError(c, fe.Code, "NOT_FOUND", "ไม่พบ endpoint นี้")
		case fiber.StatusMethodNotAllowed:
			return writeError(c, fe.Code, "METHOD_NOT_ALLOWED", "endpoint นี้ไม่รองรับ method ที่ส่งมา")
		default:
			return writeError(c, fe.Code, "REQUEST_ERROR", fe.Message)

		}
	}
	log.Printf("internal error: %s %s: %v", c.Method(), c.Path(), err)
	return writeError(c, fiber.StatusInternalServerError, "INTERNAL_ERROR", "เกิดข้อผิดพลาดภายในระบบ")
}
