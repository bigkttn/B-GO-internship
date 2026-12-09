package service

import (
	"context"
	"fmt"
	"time"

	"expenseapp/domain"
)

// ClaimService คือกฎธุรกิจของใบเบิก: ใครทำอะไรได้ และเปลี่ยนสถานะไปไหน
// รู้จักแค่ interface ของ repository จึงใช้ของปลอมแทนตอน test ได้
type ClaimService struct {
	claims     domain.ClaimRepository
	categories domain.CategoryRepository
}

// NewClaimService สร้าง service โดยรับ repository มาจากข้างนอก (main.go หรือ test)
func NewClaimService(claims domain.ClaimRepository, categories domain.CategoryRepository) *ClaimService {
	return &ClaimService{claims: claims, categories: categories}
}

// Create สร้างใบเบิก draft ให้ user เฉพาะ employee เพราะ role อื่นไม่มีหัวหน้าอนุมัติขั้นแรก
func (s *ClaimService) Create(ctx context.Context, user domain.User) (*domain.ExpenseClaim, error) {
	if user.Role != domain.RoleEmployee {
		return nil, domain.ErrForbidden
	}
	claim := domain.ExpenseClaim{OwnerID: user.ID, Status: domain.StatusDraft}
	if err := s.claims.Create(ctx, &claim); err != nil {
		return nil, err
	}
	// ใบใหม่ยังไม่มีรายการ ใส่ slice ว่างเพื่อให้ JSON เป็น [] ไม่ใช่ null
	claim.Items = []domain.ExpenseItem{}
	return &claim, nil
}

// Get ดูใบเบิก 1 ใบ ไม่พบ = ErrNotFound, ไม่มีสิทธิ์ดู = ErrForbidden
func (s *ClaimService) Get(ctx context.Context, user domain.User, id uint) (*domain.ExpenseClaim, error) {
	claim, err := s.claims.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if !canView(user, *claim) {
		return nil, domain.ErrForbidden
	}
	return claim, nil
}

// checkOwner ตรวจว่ามีใบนี้และ user เป็นเจ้าของ ใช้ก่อนแก้หรือลบทุกครั้ง
func (s *ClaimService) checkOwner(ctx context.Context, user domain.User, claimID uint) error {
	claim, err := s.claims.FindByID(ctx, claimID)
	if err != nil {
		return err
	}
	if claim.OwnerID != user.ID {
		return domain.ErrForbidden
	}
	return nil
}

// checkCategory ตรวจว่ามีหมวดค่าใช้จ่ายนี้จริง field บอกว่าถ้าไม่พบ ให้ชี้ไปที่ช่องไหน
func (s *ClaimService) checkCategory(ctx context.Context, categoryID uint, field string) error {
	ok, err := s.categories.Exists(ctx, categoryID)
	if err != nil {
		return err
	}
	if !ok {
		return &domain.FieldError{Field: field, Err: domain.ErrCategoryNotFound}
	}
	return nil
}

// AddItem เพิ่มรายการในใบของตัวเอง
// สถานะใบและยอดรวมจัดการใน repository เพราะต้องทำหลังล็อกใบแล้ว
func (s *ClaimService) AddItem(ctx context.Context, user domain.User, claimID uint, item domain.ExpenseItem) (*domain.ExpenseItem, error) {

	if err := s.checkOwner(ctx, user, claimID); err != nil {
		return nil, err
	}

	if err := s.checkCategory(ctx, item.CategoryID, "category_id"); err != nil {
		return nil, err
	}

	item.ClaimID = claimID
	if err := s.claims.AddItem(ctx, &item); err != nil {
		return nil, err
	}
	return &item, nil

}

// UpdateItem แก้รายการในใบของตัวเอง ตรวจเหมือน AddItem
func (s *ClaimService) UpdateItem(ctx context.Context, user domain.User, claimID, itemID uint, item domain.ExpenseItem) (*domain.ExpenseItem, error) {
	if err := s.checkOwner(ctx, user, claimID); err != nil {
		return nil, err
	}
	if err := s.checkCategory(ctx, item.CategoryID, "category_id"); err != nil {
		return nil, err
	}
	item.ID = itemID
	item.ClaimID = claimID
	if err := s.claims.UpdateItem(ctx, &item); err != nil {
		return nil, err
	}

	return &item, nil
}

// DeleteItem ลบรายการออกจากใบของตัวเอง
func (s *ClaimService) DeleteItem(ctx context.Context, user domain.User, claimID, itemID uint) error {
	if err := s.checkOwner(ctx, user, claimID); err != nil {
		return err
	}
	return s.claims.DeleteItem(ctx, claimID, itemID)
}

// Delete ลบใบของตัวเองทั้งใบ (repository ตรวจว่าเป็น draft หรือ returned)
func (s *ClaimService) Delete(ctx context.Context, user domain.User, claimID uint) error {
	if err := s.checkOwner(ctx, user, claimID); err != nil {
		return err
	}
	return s.claims.Delete(ctx, claimID)
}

// canView บอกว่า user ดูใบนี้ได้ไหม
func canView(user domain.User, claim domain.ExpenseClaim) bool {
	switch {
	case claim.OwnerID == user.ID: //เป็น เจ้าของใบเบิกเอง → ดูได้เสมอ (ไม่ว่าจะเป็น role ไหน)
		return true
	case user.Role == domain.RoleFinance: //เป็น ฝ่ายการเงิน (finance) → ดูใบเบิกได้ ทุกใบ ในระบบ
		return true
	case user.Role == domain.RoleManager:
		// หัวหน้าดูได้เฉพาะใบของลูกทีมตัวเอง (เช็ก nil ก่อน กัน panic)
		return claim.Owner != nil && claim.Owner.ManagerID != nil && *claim.Owner.ManagerID == user.ID
	default:
		return false
	}

}

// Act ทำ action (submit/approve/reject/return) กับใบเบิก แล้วคืนใบที่อัปเดตแล้ว
// reason เป็น nil ได้ (handler ตรวจแล้วว่า reject/return ต้องมี)
func (s *ClaimService) Act(ctx context.Context, user domain.User, claimID uint, action string, reason *string) (*domain.ExpenseClaim, error) {
	// ส่งฟังก์ชันตัดสินให้ repository เรียก หลังล็อกใบแล้ว ข้อมูลที่ใช้ตัดสินจึงเป็นค่าล่าสุด
	err := s.claims.ChangeStatus(ctx, claimID, func(claim *domain.ExpenseClaim) (*domain.ExpenseAction, error) {
		// ถามกฎว่าทำได้ไหม ได้สถานะใหม่ หรือ error (403/409) ซึ่งทำให้ยกเลิกทั้งหมด
		to, err := nextStatus(user, *claim, action)
		if err != nil {
			return nil, err
		}
		// กรอกประวัติก่อนเปลี่ยนสถานะ เพื่อให้ FromStatus เป็นสถานะเดิม
		history := &domain.ExpenseAction{
			ClaimID:    claim.ID,
			ActorID:    user.ID,
			Action:     action,
			FromStatus: claim.Status,
			ToStatus:   to,
			Reason:     reason,
		}
		// เปลี่ยนสถานะในหน่วยความจำ repository จะเป็นคน UPDATE ลง DB
		claim.Status = history.ToStatus
		// จดเวลาที่ส่งใบ (เฉพาะ submit)
		if action == domain.ActionSubmit {
			now := time.Now()
			claim.SubmittedAt = &now
		}
		// ส่งประวัติให้ repository INSERT ใน transaction เดียวกับสถานะ
		return history, nil
	})
	if err != nil {
		return nil, err
	}
	// โหลดใบล่าสุดพร้อมรายการ ส่งกลับให้ handler ตอบผู้ใช้
	return s.claims.FindByID(ctx, claimID)
}

// nextStatus คือกฎการอนุมัติทั้งหมด: คืนสถานะใหม่ หรือ error ถ้าทำไม่ได้
// ลำดับการตรวจ: ใบของตัวเอง → มีสิทธิ์กับใบนี้ไหม (403) → ถึงคิวหรือยัง (409)
func nextStatus(user domain.User, claim domain.ExpenseClaim, action string) (string, error) {
	// submit: เจ้าของส่งใบที่เป็น draft หรือ returned และมีรายการแล้ว
	if action == domain.ActionSubmit {
		// ไม่ใช่เจ้าของใบ ส่งแทนกันไม่ได้ (403)
		if claim.OwnerID != user.ID {
			return "", domain.ErrForbidden
		}
		// ส่งได้เฉพาะ draft หรือ returned กันส่งใบเดิมซ้ำ (409)
		if !claim.Editable() {
			return "", domain.ErrInvalidStatus
		}
		// ใบว่าง ไม่มีอะไรให้อนุมัติ (409)
		if len(claim.Items) == 0 {
			return "", domain.ErrEmptyClaim
		}
		// ผ่านครบ ไปรอหัวหน้าเสมอ ไม่ว่ายอดเท่าไร
		return domain.StatusPendingManager, nil
	}

	// approve, reject, return: ห้ามทำกับใบของตัวเอง
	if claim.OwnerID == user.ID {
		return "", domain.ErrSelfApproval
	}
	isManager := user.Role == domain.RoleManager && claim.Owner != nil && claim.Owner.ManagerID != nil && *claim.Owner.ManagerID == user.ID
	isFinance := user.Role == domain.RoleFinance
	if !isManager && !isFinance {
		return "", domain.ErrForbidden
	}
	// หัวหน้าทำได้ตอน pending_manager, finance ทำได้ตอน pending_finance
	myTurn := (claim.Status == domain.StatusPendingManager && isManager) || (claim.Status == domain.StatusPendingFinance && isFinance)
	if !myTurn {
		return "", domain.ErrInvalidStatus
	}

	switch action {
	case domain.ActionReject:
		return domain.StatusRejected, nil
	case domain.ActionReturn:
		return domain.StatusReturned, nil
	}

	// เหลือแค่ approve: หัวหน้าอนุมัติแล้วยอดเกิน 5,000 ต้องต่อ finance นอกนั้นจบ
	if claim.Status == domain.StatusPendingManager && claim.TotalAmount.GreaterThan(domain.FinanceThreshold) {
		return domain.StatusPendingFinance, nil
	}
	return domain.StatusApproved, nil
}

// ListActions ดูประวัติของใบ ใครดูใบได้ก็ดูประวัติได้ จึงใช้ Get ตรวจสิทธิ์
func (s *ClaimService) ListActions(ctx context.Context, user domain.User, claimID uint) ([]domain.ExpenseAction, error) {
	if _, err := s.Get(ctx, user, claimID); err != nil {
		return nil, err
	}
	return s.claims.ListActions(ctx, claimID)
}

// List คืนใบที่ user มีสิทธิ์เห็น ตามกฎเดียวกับ canView
func (s *ClaimService) List(ctx context.Context, user domain.User, status string, page, pageSize int) ([]domain.ExpenseClaim, int64, error) {
	// f คือใบสั่งให้ repository: เอาสถานะไหน กี่ใบ และข้ามกี่ใบ (หน้า 2 หน้าละ 20 = ข้าม 20)
	f := domain.ClaimFilter{Status: status, Limit: pageSize, Offset: (page - 1) * pageSize}
	// เติมว่าเห็นใบของใครได้บ้าง ค่าที่ไม่ได้เติมเป็น 0 = ไม่กรอง
	switch user.Role {
	case domain.RoleEmployee:
		// เฉพาะใบของตัวเอง
		f.OwnerID = user.ID
	case domain.RoleManager:
		// เฉพาะใบของลูกทีม
		f.ManagerID = user.ID
	case domain.RoleFinance:
		// เห็นทุกใบ ไม่ต้องกรองเจ้าของ
	default:
		return nil, 0, domain.ErrForbidden // role ที่ไม่รู้จักต้องไม่เห็นอะไรเลย
	}
	return s.claims.List(ctx, f)
}

// ReplaceItems แทนที่รายการทั้งหมดในใบของตัวเอง แล้วคืนใบล่าสุดพร้อมยอดรวมใหม่
func (s *ClaimService) ReplaceItems(ctx context.Context, user domain.User, claimID uint, items []domain.ExpenseItem) (*domain.ExpenseClaim, error) {
	if err := s.checkOwner(ctx, user, claimID); err != nil {
		return nil, err
	}
	for i, item := range items {
		if err := s.checkCategory(ctx, item.CategoryID, fmt.Sprintf("items.%d.category_id", i)); err != nil {
			return nil, err
		}
	}
	if err := s.claims.ReplaceItems(ctx, claimID, items); err != nil {
		return nil, err
	}
	return s.claims.FindByID(ctx, claimID)
}
