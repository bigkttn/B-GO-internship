package domain

import "time"

const (
	ActionSubmit  = "submit"
	ActionApprove = "approve"
	ActionReject  = "reject"
	ActionReturn  = "return"
)

// ExpenseAction คือประวัติ 1 ครั้ง: ใคร (ActorID) ทำอะไร (Action) กับใบไหน เปลี่ยนสถานะจากอะไรเป็นอะไร
// ตารางนี้เพิ่มได้อย่างเดียว ไม่มีการแก้หรือลบ
type ExpenseAction struct {
	ID         uint          `gorm:"primaryKey" json:"id"`
	ClaimID    uint          `gorm:"not null;index:idx_expense_actions_claim_created,priority:1" json:"claim_id"`
	Claim      *ExpenseClaim `gorm:"foreignKey:ClaimID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"-"`
	ActorID    uint          `gorm:"not null;index" json:"actor_id"`
	Actor      *User         `gorm:"foreignKey:ActorID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT" json:"-"`
	Action     string        `gorm:"type:varchar(20);not null;check:action IN ('submit','approve','reject','return')" json:"action"`
	FromStatus string        `gorm:"type:varchar(20);not null;check:from_status IN ('draft','pending_manager','pending_finance','approved','rejected','returned')" json:"from_status"`
	ToStatus   string        `gorm:"type:varchar(20);not null;check:to_status IN ('draft','pending_manager','pending_finance','approved','rejected','returned')" json:"to_status"`
	Reason     *string       `gorm:"type:text;check:action NOT IN ('reject','return') OR (reason IS NOT NULL AND btrim(reason) <> '')" json:"reason"`
	CreatedAt  time.Time     `gorm:"not null;index:idx_expense_actions_claim_created,priority:2" json:"created_at"`
}
