package service

import (
	"context"
	"time"

	"expenseapp/domain"
)

type ClaimService struct {
	claims     domain.ClaimRepository
	categories domain.CategoryRepository
}

func NewClaimService(claims domain.ClaimRepository, categories domain.CategoryRepository) *ClaimService {
	return &ClaimService{claims: claims, categories: categories}
}

func (s *ClaimService) Create(ctx context.Context, user domain.User) (*domain.ExpenseClaim, error) {
	if user.Role != domain.RoleEmployee {
		return nil, domain.ErrForbidden
	}
	claim := domain.ExpenseClaim{OwnerID: user.ID, Status: domain.StatusDraft}
	if err := s.claims.Create(ctx, &claim); err != nil {
		return nil, err
	}
	claim.Items = []domain.ExpenseItem{}
	return &claim, nil
}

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

func (s *ClaimService) checkCategory(ctx context.Context, categoryID uint) error {
	ok, err := s.categories.Exists(ctx, categoryID)
	if err != nil {
		return err
	}
	if !ok {
		return domain.ErrCategoryNotFound
	}
	return nil
}

func (s *ClaimService) AddItem(ctx context.Context, user domain.User, claimID uint, item domain.ExpenseItem) (*domain.ExpenseItem, error) {

	if err := s.checkOwner(ctx, user, claimID); err != nil {
		return nil, err
	}

	if err := s.checkCategory(ctx, item.CategoryID); err != nil {
		return nil, err
	}

	item.ClaimID = claimID
	if err := s.claims.AddItem(ctx, &item); err != nil {
		return nil, err
	}
	return &item, nil

}

func (s *ClaimService) UpdateItem(ctx context.Context, user domain.User, claimID, itemID uint, item domain.ExpenseItem) (*domain.ExpenseItem, error) {
	if err := s.checkOwner(ctx, user, claimID); err != nil {
		return nil, err
	}
	if err := s.checkCategory(ctx, item.CategoryID); err != nil {
		return nil, err
	}
	item.ID = itemID
	item.ClaimID = claimID
	if err := s.claims.UpdateItem(ctx, &item); err != nil {
		return nil, err
	}

	return &item, nil
}

func (s *ClaimService) DeleteItem(ctx context.Context, user domain.User, claimID, itemID uint) error {
	if err := s.checkOwner(ctx, user, claimID); err != nil {
		return err
	}
	return s.claims.DeleteItem(ctx, claimID, itemID)
}

func (s *ClaimService) Delete(ctx context.Context, user domain.User, claimID uint) error {
	if err := s.checkOwner(ctx, user, claimID); err != nil {
		return err
	}
	return s.claims.Delete(ctx, claimID)
}

// ทำหน้าที่อะไร
func canView(user domain.User, claim domain.ExpenseClaim) bool {
	switch {
	case claim.OwnerID == user.ID: //เป็น เจ้าของใบเบิกเอง → ดูได้เสมอ (ไม่ว่าจะเป็น role ไหน)
		return true
	case user.Role == domain.RoleFinance: //เป็น ฝ่ายการเงิน (finance) → ดูใบเบิกได้ ทุกใบ ในระบบ
		return true
	case user.Role == domain.RoleManager:
		return claim.Owner != nil && claim.Owner.ManagerID != nil && *claim.Owner.ManagerID == user.ID
	default:
		return false
	}

}

// Act ทำ action (submit/approve/reject/return) กับใบเบิก แล้วคืนใบที่อัปเดตแล้ว
// reason เป็น nil ได้ (handler ตรวจแล้วว่า reject/return ต้องมี)
func (s *ClaimService) Act(ctx context.Context, user domain.User, claimID uint, action string, reason *string) (*domain.ExpenseClaim, error) {
	err := s.claims.ChangeStatus(ctx, claimID, func(claim *domain.ExpenseClaim) (*domain.ExpenseAction, error) {
		to, err := nextStatus(user, *claim, action)
		if err != nil {
			return nil, err
		}
		history := &domain.ExpenseAction{
			ClaimID:    claim.ID,
			ActorID:    user.ID,
			Action:     action,
			FromStatus: claim.Status,
			ToStatus:   to,
			Reason:     reason,
		}
		claim.Status = history.ToStatus
		if action == domain.ActionSubmit {
			now := time.Now()
			claim.SubmittedAt = &now
		}
		return history, nil
	})
	if err != nil {
		return nil, err
	}
	return s.claims.FindByID(ctx, claimID)
}

func nextStatus(user domain.User, claim domain.ExpenseClaim, action string) (string, error) {
	if action == domain.ActionSubmit {
		if claim.OwnerID != user.ID {
			return "", domain.ErrForbidden
		}
		if !claim.Editable() {
			return "", domain.ErrInvalidStatus
		}
		if len(claim.Items) == 0 {
			return "", domain.ErrEmptyClaim
		}
		return domain.StatusPendingManager, nil
	}

	if claim.OwnerID == user.ID {
		return "", domain.ErrSelfApproval
	}
	isManager := user.Role == domain.RoleManager && claim.Owner != nil && claim.Owner.ManagerID != nil && *claim.Owner.ManagerID == user.ID
	isFinance := user.Role == domain.RoleFinance
	if !isManager && !isFinance {
		return "", domain.ErrForbidden
	}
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

	if claim.Status == domain.StatusPendingManager && claim.TotalAmount.GreaterThan(domain.FinanceThreshold) {
		return domain.StatusPendingFinance, nil
	}
	return domain.StatusApproved, nil
}

func (s *ClaimService) ListActions(ctx context.Context, user domain.User, claimID uint) ([]domain.ExpenseAction, error) {
	if _, err := s.Get(ctx, user, claimID); err != nil {
		return nil, err
	}
	return s.claims.ListActions(ctx, claimID)
}

// List คืนใบที่ user มีสิทธิ์เห็น ตามกฎเดียวกับ canView
func (s *ClaimService) List(ctx context.Context, user domain.User, status string, page, pageSize int) ([]domain.ExpenseClaim, int64, error) {
	f := domain.ClaimFilter{Status: status, Limit: pageSize, Offset: (page - 1) * pageSize}
	switch user.Role {
	case domain.RoleEmployee:
		f.OwnerID = user.ID
	case domain.RoleManager:
		f.ManagerID = user.ID
	case domain.RoleFinance:
		// เห็นทุกใบ ไม่ต้องกรองเจ้าของ
	default:
		return nil, 0, domain.ErrForbidden // role ที่ไม่รู้จักต้องไม่เห็นอะไรเลย
	}
	return s.claims.List(ctx, f)
}
