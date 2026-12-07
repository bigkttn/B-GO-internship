package domain

import (
	"database/sql/driver"
	"fmt"
	"time"

	"github.com/shopspring/decimal"
)

const (
	StatusDraft          = "draft"           //draft
	StatusPendingManager = "pending_manager" //รอหัวหน้า
	StatusPendingFinance = "pending_finance" //รอ finance
	StatusApproved       = "approved"        // ผ่าน
	StatusRejected       = "rejected"        // ไม่อนุมัติ และจบเลย
	StatusReturned       = "returned"        // ยังไม่อนุมัติ แต่ให้โอกาสแก้
)

type ExpenseClaim struct {
	ID          uint            `gorm:"primaryKey" json:"id"`
	OwnerID     uint            `gorm:"not null;index:idx_expense_claims_owner_status,priority:1" json:"owner_id"`
	Owner       *User           `gorm:"foreignKey:OwnerID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT" json:"-"`
	Status      string          `gorm:"type:varchar(20);not null;default:draft;index:idx_expense_claims_owner_status,priority:2;index;check:status IN('draft','pending_manager','pending_finance','approved','rejected','returned')" json:"status"`
	TotalAmount decimal.Decimal `gorm:"type:numeric(12,2);not null;default:0;check:total_amount >= 0" json:"total_amount"`
	SubmittedAt *time.Time      `json:"submitted_at"`
	CreatedAt   time.Time       `gorm:"not null" json:"created_at"`
	UpdatedAt   time.Time       `gorm:"not null" json:"updated_at"`
	Items       []ExpenseItem   `gorm:"foreignKey:ClaimID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"items"`
}

func (c ExpenseClaim) Editable() bool {
	return c.Status == StatusDraft || c.Status == StatusReturned
}

type ExpenseItem struct {
	ID          uint            `gorm:"primaryKey" json:"id"`
	ClaimID     uint            `gorm:"not null;index" json:"claim_id"`
	CategoryID  uint            `gorm:"not null;index" json:"category_id"`
	Category    *Category       `gorm:"foreignKey:CategoryID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT" json:"-"`
	Amount      decimal.Decimal `gorm:"type:numeric(12,2);not null;check:amount > 0" json:"amount"`
	ExpenseDate Date            `gorm:"type:date;not null" json:"expense_date"`
	Description string          `gorm:"type:varchar(500);not null" json:"description"`
	CreatedAt   time.Time       `gorm:"not null" json:"created_at"`
	UpdatedAt   time.Time       `gorm:"not null" json:"updated_at"`
}

// Date คือวันที่ไม่มีเวลา: เก็บใน DB เป็น date, ส่งออก JSON เป็น "2006-01-02"
type Date struct{ time.Time }

func (d Date) MarshalJSON() ([]byte, error) {
	return []byte(`"` + d.Format(time.DateOnly) + `"`), nil
}

func (d Date) Value() (driver.Value, error) {
	return d.Format(time.DateOnly), nil
}

func (d *Date) Scan(v any) error {
	t, ok := v.(time.Time)
	if !ok {
		return fmt.Errorf("cannot scan %T into Date", v)
	}
	d.Time = t
	return nil
}

var FinanceThreshold = decimal.NewFromInt(5000)
var MaxAmount = decimal.RequireFromString("9999999999.99")

// สถานะทั้งหมดที่มีในระบบ ใช้ตรวจค่าที่ client ส่งมากรอง
var Statuses = []string{
	StatusDraft, StatusPendingManager, StatusPendingFinance, StatusApproved, StatusRejected, StatusReturned,
}

type ClaimFilter struct {
	OwnerID   uint
	ManagerID uint
	Status    string
	Limit     int
	Offset    int
}
