package handler

import (
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"expenseapp/domain"
	"expenseapp/service"

	"github.com/gofiber/fiber/v3"
	"github.com/shopspring/decimal"
)

type ClaimHandler struct {
	svc *service.ClaimService
}

func NewClaimHandler(svc *service.ClaimService) *ClaimHandler {
	return &ClaimHandler{svc: svc}
}

func (h *ClaimHandler) Create(c fiber.Ctx) error {
	claim, err := h.svc.Create(c.Context(), currentUser(c))
	if err != nil {
		return writeServiceError(c, err)
	}
	return c.Status(fiber.StatusCreated).JSON(claim)
}

func (h *ClaimHandler) Get(c fiber.Ctx) error {
	id := fiber.Params[uint](c, "id")
	if id == 0 {
		return writeValidationError(c, "id ต้องเป็นตัวเลขที่มากกว่า 0")
	}
	claim, err := h.svc.Get(c.Context(), currentUser(c), id)
	if err != nil {
		return writeServiceError(c, err)
	}
	return c.JSON(claim)
}

type itemRequest struct {
	CategoryID  uint            `json:"category_id"`
	Amount      decimal.Decimal `json:"amount"`
	ExpenseDate string          `json:"expense_date"`
	Description string          `json:"description"`
}

func (h *ClaimHandler) AddItem(c fiber.Ctx) error {
	id := fiber.Params[uint](c, "id")
	if id == 0 {
		return writeValidationError(c, "id ต้องเป็นตัวเลขที่มากกว่า 0")
	}
	var req itemRequest
	if err := c.Bind().Body(&req); err != nil {
		return writeValidationError(c, "body ต้องเป็น JSON ที่ถูกต้อง")
	}
	item, msg := req.toItem()
	if msg != "" {
		return writeValidationError(c, msg)
	}
	created, err := h.svc.AddItem(c.Context(), currentUser(c), id, item)
	if err != nil {
		return writeServiceError(c, err)
	}
	return c.Status(fiber.StatusCreated).JSON(created)
}

// toItem ตรวจทุก field แล้วแปลงเป็น domain.ExpenseItem
// คืนข้อความ error ภาษาไทย ถ้าไม่ผ่าน ("" = ผ่าน)
func (r itemRequest) toItem() (domain.ExpenseItem, string) {
	if r.CategoryID == 0 {
		return domain.ExpenseItem{}, "category_id ต้องระบุและมากกว่า 0"
	}
	if r.Amount.Sign() <= 0 {
		return domain.ExpenseItem{}, "amount ต้องมากกว่า 0"
	}
	if !r.Amount.Equal(r.Amount.Round(2)) {
		return domain.ExpenseItem{}, "amount มีทศนิยมได้ไม่เกิน 2 ตำแหน่ง"
	}
	if r.Amount.GreaterThan(domain.MaxAmount) {
		return domain.ExpenseItem{}, "amount ต้องไม่เกิน 9999999999.99"
	}
	date, err := time.Parse(time.DateOnly, r.ExpenseDate)
	if err != nil {
		return domain.ExpenseItem{}, "expense_date ต้องเป็นรูปแบบ YYYY-MM-DD"
	}
	desc := strings.TrimSpace(r.Description)
	if desc == "" || utf8.RuneCountInString(desc) > 500 {
		return domain.ExpenseItem{}, "description ต้องมี 1-500 ตัวอักษร"
	}
	return domain.ExpenseItem{
		CategoryID:  r.CategoryID,
		Amount:      r.Amount,
		ExpenseDate: domain.Date{Time: date},
		Description: desc,
	}, ""
}

func (h *ClaimHandler) UpdateItem(c fiber.Ctx) error {
	id := fiber.Params[uint](c, "id")
	itemID := fiber.Params[uint](c, "itemId")

	if id == 0 || itemID == 0 {
		return writeValidationError(c, "id และ itemId ต้องเป็นตัวเลขที่มากกว่า 0")
	}

	var req itemRequest
	if err := c.Bind().Body(&req); err != nil {
		return writeValidationError(c, "body ต้องเป็น JSON ที่ถูกต้อง")
	}
	item, msg := req.toItem()
	if msg != "" {
		return writeValidationError(c, msg)
	}
	updated, err := h.svc.UpdateItem(c.Context(), currentUser(c), id, itemID, item)
	if err != nil {
		return writeServiceError(c, err)
	}
	return c.JSON(updated)
}

func (h *ClaimHandler) DeleteItem(c fiber.Ctx) error {
	id := fiber.Params[uint](c, "id")
	itemID := fiber.Params[uint](c, "itemId")
	if id == 0 || itemID == 0 {
		return writeValidationError(c, "id และ itemId ต้องเป็นตัวเลขที่มากกว่า 0")
	}
	if err := h.svc.DeleteItem(c.Context(), currentUser(c), id, itemID); err != nil {
		return writeServiceError(c, err)
	}
	return c.SendStatus(fiber.StatusNoContent)
}

func (h *ClaimHandler) Delete(c fiber.Ctx) error {
	id := fiber.Params[uint](c, "id")
	if id == 0 {
		return writeValidationError(c, "id ต้องเป็นตัวเลขที่มากกว่า 0")
	}
	if err := h.svc.Delete(c.Context(), currentUser(c), id); err != nil {
		return writeServiceError(c, err)
	}
	return c.SendStatus(fiber.StatusNoContent)
}

type actionRequest struct {
	Reason string `json:"reason"`
}

func (h *ClaimHandler) Submit(c fiber.Ctx) error  { return h.act(c, domain.ActionSubmit) }
func (h *ClaimHandler) Approve(c fiber.Ctx) error { return h.act(c, domain.ActionApprove) }
func (h *ClaimHandler) Reject(c fiber.Ctx) error  { return h.act(c, domain.ActionReject) }
func (h *ClaimHandler) Return(c fiber.Ctx) error  { return h.act(c, domain.ActionReturn) }

func (h *ClaimHandler) act(c fiber.Ctx, action string) error {
	id := fiber.Params[uint](c, "id")
	if id == 0 {
		return writeValidationError(c, "id ต้องเป็นตัวเลขที่มากกว่า 0")
	}
	var req actionRequest
	if len(c.Body()) > 0 {
		if err := c.Bind().Body(&req); err != nil {
			return writeValidationError(c, "body ต้องเป็น JSON ที่ถูกต้อง")
		}
	}
	reason := strings.TrimSpace(req.Reason)
	needReason := action == domain.ActionReject || action == domain.ActionReturn
	if needReason && reason == "" {
		return writeValidationError(c, "reason ต้องระบุเมื่อปฏิเสธหรือส่งกลับ")
	}
	if utf8.RuneCountInString(reason) > 1000 {
		return writeValidationError(c, "reason ต้องไม่เกิน 1000 ตัวอักษร")
	}
	var reasonPtr *string
	if reason != "" {
		reasonPtr = &reason
	}
	claim, err := h.svc.Act(c.Context(), currentUser(c), id, action, reasonPtr)
	if err != nil {
		return writeServiceError(c, err)
	}
	return c.JSON(claim)
}

func (h *ClaimHandler) ListActions(c fiber.Ctx) error {
	id := fiber.Params[uint](c, "id")
	if id == 0 {
		return writeValidationError(c, "id ต้องเป็นตัวเลขที่มากกว่า 0")
	}
	actions, err := h.svc.ListActions(c.Context(), currentUser(c), id)
	if err != nil {
		return writeServiceError(c, err)
	}
	return c.JSON(actions)
}

const maxPage = 1_000_000 // กัน (page-1)*page_size ล้นจนติดลบ

// queryInt อ่านตัวเลขจาก query string: ไม่ส่งมา = def, ไม่ใช่ตัวเลขหรือไม่อยู่ใน 1-max = false
func queryInt(c fiber.Ctx, name string, def, max int) (int, bool) {
	raw := c.Query(name)
	if raw == "" {
		return def, true
	}
	n, err := strconv.Atoi(raw)
	return n, err == nil && n >= 1 && n <= max
}

func (h *ClaimHandler) List(c fiber.Ctx) error {
	page, ok := queryInt(c, "page", 1, maxPage)
	if !ok {
		return writeValidationError(c, "page ต้องเป็นตัวเลข 1-1000000")
	}
	pageSize, ok := queryInt(c, "page_size", 20, 100)
	if !ok {
		return writeValidationError(c, "page_size ต้องเป็นตัวเลข 1-100")
	}
	status := c.Query("status")
	if status != "" && !slices.Contains(domain.Statuses, status) {
		return writeValidationError(c, "status ต้องเป็นหนึ่งใน "+strings.Join(domain.Statuses, ", "))
	}
	claims, total, err := h.svc.List(c.Context(), currentUser(c), status, page, pageSize)
	if err != nil {
		return writeServiceError(c, err)
	}
	return c.JSON(fiber.Map{"data": claims, "page": page, "page_size": pageSize, "total": total})

}
