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

func (s *ClaimService) AddItem(ctx context.Context, user domain.User, claimID uint, item domain.ExpenseItem) (*domain.ExpenseItem, error) {
	claim, err := s.claims.FindByID(ctx, claimID)
	if err != nil {
		return nil, err
	}
	if claim.OwnerID != user.ID {
		return nil, domain.ErrForbidden
	}
	ok, err := s.categories.Exists(ctx, item.CategoryID)
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, domain.ErrCategoryNotFound
	}
	item.ClaimID = claimID
	if err := s.claims.AddItem(ctx, &item); err != nil {
		return nil, err
	}
	return &item, nil

}

func canView(user domain.User, claim domain.ExpenseClaim) bool {
	switch {
	case claim.OwnerID == user.ID:
		return true
	case user.Role == domain.RoleFinance:
		return true
	case user.Role == domain.RoleManager:
		return claim.Owner != nil && claim.Owner.ManagerID != nil && *claim.Owner.ManagerID == user.ID
	default:
		return false
	}

}
