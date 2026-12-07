package repository

import (
	"context"
	"errors"
	"expenseapp/domain"

	"github.com/shopspring/decimal"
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
	// sum := tx.Model(&domain.ExpenseItem{}).Select("COALESCE(SUM(amount),0)").Where("claim_id = ?", claimID)
	// return tx.Model(&domain.ExpenseClaim{}).Where("id = ?", claimID).Update("total_amount", sum).Error
	var sum decimal.Decimal
	err := tx.Model(&domain.ExpenseItem{}).
		Select("COALESCE(SUM(amount),0)").
		Where("claim_id = ?", claimID).Row().Scan(&sum)
	if err != nil {
		return err
	}
	if sum.GreaterThan(domain.MaxAmount) {
		return domain.ErrTotalTooLarge
	}
	return tx.Model(&domain.ExpenseClaim{}).Where("id = ?", claimID).Update("total_amount", sum).Error
}

// UpdateItem implements [domain.ClaimRepository].
func (r *claimRepository) UpdateItem(ctx context.Context, item *domain.ExpenseItem) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockEditableClaim(tx, item.ClaimID); err != nil {
			return err
		}
		res := tx.Model(&domain.ExpenseItem{}).
			Where("id = ? AND claim_id = ?", item.ID, item.ClaimID).
			Updates(map[string]any{
				"category_id":  item.CategoryID,
				"amount":       item.Amount,
				"expense_date": item.ExpenseDate,
				"description":  item.Description,
			})
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return domain.ErrNotFound
		}
		if err := recalcTotal(tx, item.ClaimID); err != nil {
			return err
		}
		return tx.First(item, item.ID).Error
	})
}

// DeleteItem implements [domain.ClaimRepository].
func (r *claimRepository) DeleteItem(ctx context.Context, claimID uint, itemID uint) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockEditableClaim(tx, claimID); err != nil {
			return err
		}
		res := tx.Where("id = ? AND claim_id = ?", itemID, claimID).Delete(&domain.ExpenseItem{})
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return domain.ErrNotFound
		}
		return recalcTotal(tx, claimID)
	})
}

// Delete implements [domain.ClaimRepository].
func (r *claimRepository) Delete(ctx context.Context, claimID uint) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockEditableClaim(tx, claimID); err != nil {
			return err
		}
		return tx.Delete(&domain.ExpenseClaim{}, claimID).Error
	})
}

// ChangeStatus ล็อกใบ → ให้ decide (กฎใน service) ตัดสินและแก้ใบในหน่วยความจำ
// → บันทึกสถานะใหม่ + เพิ่มประวัติ ทั้งหมดใน transaction เดียว
func (r *claimRepository) ChangeStatus(ctx context.Context, claimID uint, decide func(claim *domain.ExpenseClaim) (*domain.ExpenseAction, error)) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// ล็อกแถวใบก่อน: request อื่นที่จะแก้ใบนี้ (approve ซ้ำ, เพิ่ม/ลบรายการ) ต้องรอจนเรา commit
		var claim domain.ExpenseClaim
		err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&claim, claimID).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return domain.ErrNotFound
		}
		if err != nil {
			return err
		}
		// โหลด Owner และ Items หลังได้ล็อกแล้ว ข้อมูลที่ decide เห็นจึงเป็นค่าล่าสุด
		if err := tx.Preload("Owner").Preload("Items").First(&claim, claimID).Error; err != nil {
			return err
		}

		action, err := decide(&claim)
		if err != nil {
			return err
		}

		err = tx.Model(&domain.ExpenseClaim{}).Where("id = ?", claimID).
			Updates(map[string]any{"status": claim.Status, "submitted_at": claim.SubmittedAt}).Error
		if err != nil {
			return err
		}
		return tx.Create(action).Error

	})
}

// ListActions implements [domain.ClaimRepository].
func (r *claimRepository) ListActions(ctx context.Context, claimID uint) ([]domain.ExpenseAction, error) {
	actions := []domain.ExpenseAction{}
	err := r.db.WithContext(ctx).Where("claim_id = ?", claimID).Order("created_at, id").Find(&actions).Error
	return actions, err
}

// List implements [domain.ClaimRepository].
func (r *claimRepository) List(ctx context.Context, f domain.ClaimFilter) ([]domain.ExpenseClaim, int64, error) {
	q := r.db.WithContext(ctx).Model(&domain.ExpenseClaim{})
	if f.OwnerID != 0 {
		q = q.Where("owner_id = ?", f.OwnerID)
	}
	if f.ManagerID != 0 {
		team := r.db.WithContext(ctx).Model(&domain.User{}).Select("id").Where("manager_id = ?", f.ManagerID)
		q = q.Where("owner_id IN (?)", team)
	}
	if f.Status != "" {
		q = q.Where("status = ?", f.Status)
	}
	q = q.Session(&gorm.Session{}) // ใช้เงื่อนไขชุดเดียวกันได้ 2 query โดยไม่ปนกัน
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	claims := []domain.ExpenseClaim{}
	err := q.Preload("Items", func(db *gorm.DB) *gorm.DB { return db.Order("id") }).
		Order("id DESC").Limit(f.Limit).Offset(f.Offset).Find(&claims).Error
	return claims, total, err
}
