package repository

import (
	"context"
	"errors"
	"expenseapp/domain"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type claimRepository struct {
	db *gorm.DB
}

func NewClaimRepository(db *gorm.DB) domain.ClaimRepository {
	return &claimRepository{db: db}
}

func (r *claimRepository) Create(ctx context.Context, claim *domain.ExpenseClaim) error {
	return r.db.WithContext(ctx).Create(claim).Error
}

func (r *claimRepository) FindByID(ctx context.Context, id uint) (*domain.ExpenseClaim, error) {
	var claim domain.ExpenseClaim
	err := r.db.WithContext(ctx).
		Preload("Owner").
		Preload("Items", func(db *gorm.DB) *gorm.DB {
			return db.Order("id")
		}).
		First(&claim, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &claim, nil
}

func (r *claimRepository) AddItem(ctx context.Context, item *domain.ExpenseItem) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockEditableClaim(tx, item.ClaimID); err != nil {
			return err
		}
		if err := tx.Create(item).Error; err != nil {
			return err
		}
		return recalcTotal(tx, item.ClaimID)
	})
}

func lockEditableClaim(tx *gorm.DB, claimID uint) error {
	var claim domain.ExpenseClaim
	err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
		Select("id", "status").
		First(&claim, claimID).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return domain.ErrNotFound
	}
	if err != nil {
		return err
	}
	if !claim.Editable() {
		return domain.ErrInvalidStatus
	}
	return nil
}

func recalcTotal(tx *gorm.DB, claimID uint) error {
	sum := tx.Model(&domain.ExpenseItem{}).Select("COALESCE(SUM(amount),0)").Where("claim_id = ?", claimID)
	return tx.Model(&domain.ExpenseClaim{}).Where("id = ?", claimID).Update("total_amount", sum).Error
}
