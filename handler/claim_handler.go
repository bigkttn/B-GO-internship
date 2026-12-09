package handler

import (
	"fmt"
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

// ClaimHandler รับ request เรื่องใบเบิก: อ่านและตรวจข้อมูล เรียก service แล้วตอบ JSON
// กฎเรื่องสิทธิ์และสถานะอยู่ใน service ไม่ได้ตรวจที่นี่
type ClaimHandler struct {
	svc *service.ClaimService
}

// NewClaimHandler สร้าง handler โดยรับ service มาจาก main.go
func NewClaimHandler(svc *service.ClaimService) *ClaimHandler {
	return &ClaimHandler{svc: svc}
}

// Create สร้างใบเบิกเปล่าสถานะ draft (POST /claims) เจ้าของใบคือผู้เรียก จึงไม่ต้องมี body
func (h *ClaimHandler) Create(c fiber.Ctx) error {
	claim, err := h.svc.Create(c.Context(), currentUser(c))
	if err != nil {
		return writeServiceError(c, err)
	}
	return c.Status(fiber.StatusCreated).JSON(claim)
}

// Get ดูใบเบิก 1 ใบพร้อมรายการ (GET /claims/:id)
func (h *ClaimHandler) Get(c fiber.Ctx) error {
	// Params คืน 0 ถ้า id ใน URL ไม่ใช่ตัวเลข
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

// itemRequest คือ body ของการเพิ่มและแก้รายการ
// ExpenseDate รับเป็น string ก่อน เพื่อตรวจรูปแบบเองแล้วตอบข้อความที่อ่านเข้าใจ
type itemRequest struct {
	CategoryID  uint            `json:"category_id"`
	Amount      decimal.Decimal `json:"amount"`
	ExpenseDate string          `json:"expense_date"`
	Description string          `json:"description"`
}

// AddItem เพิ่มรายการในใบเบิก (POST /claims/:id/items)
func (h *ClaimHandler) AddItem(c fiber.Ctx) error {
	id := fiber.Params[uint](c, "id")
	if id == 0 {
		return writeValidationError(c, "id ต้องเป็นตัวเลขที่มากกว่า 0")
	}
	var req itemRequest
	if err := c.Bind().Body(&req); err != nil {
		return writeValidationError(c, "body ต้องเป็น JSON ที่ถูกต้อง")
	}
	item, fe := req.toItem() // ตรวจทุก field แล้วคืน 2 ค่า
	if fe != nil {           // มีข้อความผิดพลาด = ไม่ผ่าน
		return writeErrorAt(c, fiber.StatusBadRequest, "VALIDATION_ERROR", fe.message, fe.field) // ตอบ 400 พร้อมข้อความนั้น
	}
	// มาถึงตรงนี้ = ผ่านแล้ว ใช้ item ต่อได้
	created, err := h.svc.AddItem(c.Context(), currentUser(c), id, item)
	if err != nil {
		return writeServiceError(c, err)
	}

	return c.Status(fiber.StatusCreated).JSON(created)
}

// fieldError คือ validation error ที่รู้ว่าเกิดที่ field ไหน
type fieldError struct{ field, message string }

// toItem ตรวจทุก field แล้วแปลงเป็น domain.ExpenseItem
// คืน *fieldError บอก field และข้อความที่ผิด หรือ nil ถ้าผ่านทุกข้อ
func (r itemRequest) toItem() (domain.ExpenseItem, *fieldError) {
	if r.CategoryID == 0 {
		return domain.ExpenseItem{}, &fieldError{"category_id", "category_id ต้องระบุและมากกว่า 0"}
	}
	if r.Amount.Sign() <= 0 {
		return domain.ExpenseItem{}, &fieldError{"amount", "amount ต้องมากกว่า 0"}
	}
	// ปัดเหลือ 2 ตำแหน่งแล้วค่าเปลี่ยน = ส่งทศนิยมมาเกิน 2 ตำแหน่ง
	if !r.Amount.Equal(r.Amount.Round(2)) {
		return domain.ExpenseItem{}, &fieldError{"amount", "amount มีทศนิยมได้ไม่เกิน 2 ตำแหน่ง"}
	}
	if r.Amount.GreaterThan(domain.MaxAmount) {
		return domain.ExpenseItem{}, &fieldError{"amount", "amount ต้องไม่เกิน 9999999999.99"}
	}
	date, err := time.Parse(time.DateOnly, r.ExpenseDate)
	if err != nil {
		return domain.ExpenseItem{}, &fieldError{"expense_date", "expense_date ต้องเป็นรูปแบบ YYYY-MM-DD"}
	}
	desc := strings.TrimSpace(r.Description)
	// นับเป็นตัวอักษร ไม่ใช่ byte เพราะอักษรไทย 1 ตัวใช้ 3 byte
	if desc == "" || utf8.RuneCountInString(desc) > 500 {
		return domain.ExpenseItem{}, &fieldError{"description", "description ต้องมี 1-500 ตัวอักษร"}
	}
	return domain.ExpenseItem{
		CategoryID:  r.CategoryID,
		Amount:      r.Amount,
		ExpenseDate: domain.Date{Time: date},
		Description: desc,
	}, nil
}

// UpdateItem แก้รายการในใบเบิก ต้องส่งมาครบทุก field (PUT /claims/:id/items/:itemId)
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
	item, fe := req.toItem()
	if fe != nil {
		return writeErrorAt(c, fiber.StatusBadRequest, "VALIDATION_ERROR", fe.message, fe.field)
	}
	updated, err := h.svc.UpdateItem(c.Context(), currentUser(c), id, itemID, item)
	if err != nil {
		return writeServiceError(c, err)
	}
	return c.JSON(updated)
}

// DeleteItem ลบรายการออกจากใบเบิก ตอบ 204 ไม่มี body (DELETE /claims/:id/items/:itemId)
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

// Delete ลบใบเบิกทั้งใบ ตอบ 204 ไม่มี body (DELETE /claims/:id)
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

// actionRequest คือ body ของ submit, approve, reject และ return
type actionRequest struct {
	Reason string `json:"reason"`
}

// ทั้ง 4 endpoint ทำงานเหมือนกัน ต่างแค่ชื่อ action จึงใช้ act ร่วมกัน
func (h *ClaimHandler) Submit(c fiber.Ctx) error  { return h.act(c, domain.ActionSubmit) }
func (h *ClaimHandler) Approve(c fiber.Ctx) error { return h.act(c, domain.ActionApprove) }
func (h *ClaimHandler) Reject(c fiber.Ctx) error  { return h.act(c, domain.ActionReject) }
func (h *ClaimHandler) Return(c fiber.Ctx) error  { return h.act(c, domain.ActionReturn) }

// act ตรวจ id และ reason แล้วให้ service เปลี่ยนสถานะใบ (POST /claims/:id/<action>)
func (h *ClaimHandler) act(c fiber.Ctx, action string) error {
	id := fiber.Params[uint](c, "id")
	if id == 0 {
		return writeValidationError(c, "id ต้องเป็นตัวเลขที่มากกว่า 0")
	}
	var req actionRequest
	// submit และ approve ไม่ส่ง body ก็ได้ จึงอ่านเฉพาะตอนที่มี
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
	// ไม่มีเหตุผล = nil เพื่อเก็บเป็น NULL ในฐานข้อมูล ไม่ใช่ข้อความว่าง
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

// ListActions ดูประวัติของใบเบิกว่าใครทำอะไรเมื่อไร (GET /claims/:id/actions)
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

// List ดูรายการใบเบิก กรองตามสถานะและแบ่งหน้า (GET /claims?status=&page=&page_size=)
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

const maxItems = 100 // กัน request ใหญ่เกินจำเป็น

// replaceItemsRequest คือ body ของ PUT /claims/:id/items
type replaceItemsRequest struct {
	Items []itemRequest `json:"items"`
}

// ReplaceItems แทนที่รายการทั้งหมดของใบด้วยชุดใหม่ (PUT /claims/:id/items)
func (h *ClaimHandler) ReplaceItems(c fiber.Ctx) error {
	id := fiber.Params[uint](c, "id")
	if id == 0 {
		return writeValidationError(c, "id ต้องเป็นตัวเลขที่มากกว่า 0")
	}
	var req replaceItemsRequest
	if err := c.Bind().Body(&req); err != nil {
		return writeValidationError(c, "body ต้องเป็น JSON ที่ถูกต้อง")
	}
	// ไม่ส่ง items มาเลย = nil, ส่ง [] มา = ลบทุกรายการ จึงแยกสองกรณีนี้ออกจากกัน
	if req.Items == nil {
		return writeErrorAt(c, fiber.StatusBadRequest, "VALIDATION_ERROR", "items ต้องระบุ (ส่ง [] ได้)", "items")
	}
	if len(req.Items) > maxItems {
		return writeErrorAt(c, fiber.StatusBadRequest, "VALIDATION_ERROR", "items ต้องไม่เกิน 100 รายการ", "items")
	}
	items := make([]domain.ExpenseItem, 0, len(req.Items))
	for i, r := range req.Items {
		item, fe := r.toItem()
		if fe != nil {
			// บอกแถวด้วย เช่น items.1.amount = แถวที่ 2 ช่องจำนวนเงิน
			return writeErrorAt(c, fiber.StatusBadRequest, "VALIDATION_ERROR", fe.message, fmt.Sprintf("items.%d.%s", i, fe.field))
		}
		items = append(items, item)
	}

	claim, err := h.svc.ReplaceItems(c.Context(), currentUser(c), id, items)
	if err != nil {
		return writeServiceError(c, err)
	}
	return c.JSON(claim)
}
