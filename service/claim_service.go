package service

import (
	"context"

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
