package repository

import (
	"context"
	"errors"
	"expenseapp/domain"

	"github.com/shopspring/decimal"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// claimRepository อ่านเขียนใบเบิกใน PostgreSQL ด้วย GORM
type claimRepository struct {
	db *gorm.DB
}

// NewClaimRepository คืนเป็น interface เพื่อให้ service ไม่รู้จัก GORM
func NewClaimRepository(db *gorm.DB) domain.ClaimRepository {
	return &claimRepository{db: db}
}

// Create เพิ่มใบเบิก 1 แถว GORM จะใส่ id ที่ได้กลับมาใน claim
func (r *claimRepository) Create(ctx context.Context, claim *domain.ExpenseClaim) error {
	return r.db.WithContext(ctx).Create(claim).Error
}

// FindByID หาใบเบิกพร้อมเจ้าของ (ใช้ตรวจสิทธิ์) และรายการ
func (r *claimRepository) FindByID(ctx context.Context, id uint) (*domain.ExpenseClaim, error) {
	var claim domain.ExpenseClaim
	err := r.db.WithContext(ctx).
		// ดึงเจ้าของใบมาด้วย service ใช้ดูว่าใครเป็นหัวหน้า
		Preload("Owner").
		// ดึงรายการในใบมาด้วย เรียงตาม id ให้ลำดับเหมือนเดิมทุกครั้ง
		Preload("Items", func(db *gorm.DB) *gorm.DB {
			return db.Order("id")
		}).
		// หาใบจาก id แล้วใส่ผลลงใน claim
		First(&claim, id).Error
	// แปลง error ของ GORM เป็นของ domain ให้ layer อื่นไม่ต้องรู้จัก GORM
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrNotFound
	}
	// error อื่น เช่น DB ล่ม ส่งต่อไปเป็น 500
	if err != nil {
		return nil, err
	}
	return &claim, nil
}

// AddItem ล็อกใบ → เพิ่มรายการ → คำนวณยอดรวมใหม่ ขั้นไหนพังยกเลิกทั้งหมด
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

// lockEditableClaim ล็อกแถวของใบ (SELECT ... FOR UPDATE) แล้วตรวจว่ายังแก้ได้
// request อื่นที่จะแก้ใบเดียวกันต้องรอจน transaction นี้จบ ต้องเรียกใน transaction เท่านั้น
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

// recalcTotal คำนวณยอดรวมใหม่จากรายการทั้งหมด ต้องเรียกหลังล็อกใบแล้ว
func recalcTotal(tx *gorm.DB, claimID uint) error {
	var sum decimal.Decimal
	// ไม่มีรายการเลย SUM จะได้ NULL จึงใช้ COALESCE ให้เป็น 0
	err := tx.Model(&domain.ExpenseItem{}).
		Select("COALESCE(SUM(amount),0)").
		Where("claim_id = ?", claimID).Row().Scan(&sum)
	if err != nil {
		return err
	}
	// เกินที่ numeric(12,2) เก็บได้ ตอบ 409 แทนปล่อยให้ DB error เป็น 500
	if sum.GreaterThan(domain.MaxAmount) {
		return domain.ErrTotalTooLarge
	}
	return tx.Model(&domain.ExpenseClaim{}).Where("id = ?", claimID).Update("total_amount", sum).Error
}

// UpdateItem ล็อกใบ → แก้รายการ → คำนวณยอดรวมใหม่
func (r *claimRepository) UpdateItem(ctx context.Context, item *domain.ExpenseItem) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockEditableClaim(tx, item.ClaimID); err != nil {
			return err
		}
		// ต้องมี claim_id ด้วย กันแก้หรือลบรายการของใบอื่นผ่าน URL ของใบตัวเอง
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
		// อ่านกลับมาเพื่อให้ได้ created_at และ updated_at ครบ
		return tx.First(item, item.ID).Error
	})
}

// DeleteItem ล็อกใบ → ลบรายการ → คำนวณยอดรวมใหม่
func (r *claimRepository) DeleteItem(ctx context.Context, claimID uint, itemID uint) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockEditableClaim(tx, claimID); err != nil {
			return err
		}
		// ต้องมี claim_id ด้วย กันแก้หรือลบรายการของใบอื่นผ่าน URL ของใบตัวเอง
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

// Delete ล็อกใบแล้วลบ รายการและประวัติถูกลบตามด้วย ON DELETE CASCADE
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
		// ถ้าไม่เจอ ให้หยุด แล้วบอกว่า "ไม่พบใบนี้" ผู้ใช้จะได้ 404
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

		// ถามกฎใน service (nextStatus) ว่าทำได้ไหม
		// ได้: claim.Status เป็นสถานะใหม่ และได้ action (ประวัติ) กลับมา  ไม่ได้: คืน error แล้วยกเลิกทั้งหมด
		action, err := decide(&claim)
		if err != nil {
			return err
		}

		// บันทึกสถานะใหม่และเวลาส่งลงใบเดิม (UPDATE)
		err = tx.Model(&domain.ExpenseClaim{}).Where("id = ?", claimID).
			Updates(map[string]any{"status": claim.Status, "submitted_at": claim.SubmittedAt}).Error
		if err != nil {
			return err
		}
		// เพิ่มประวัติ 1 แถวว่าใครทำอะไร (INSERT) พังตรงนี้ สถานะที่เพิ่งแก้ก็ถูกยกเลิกด้วย
		return tx.Create(action).Error

	})
}

// ListActions ดึงประวัติของใบ เรียงจากเก่าไปใหม่
func (r *claimRepository) ListActions(ctx context.Context, claimID uint) ([]domain.ExpenseAction, error) {
	// เริ่มจาก slice ว่าง ถ้าไม่มีข้อมูล JSON จะเป็น [] ไม่ใช่ null
	actions := []domain.ExpenseAction{}
	err := r.db.WithContext(ctx).Where("claim_id = ?", claimID).Order("created_at, id").Find(&actions).Error
	return actions, err
}

// List ดึงใบเบิก 1 หน้าตามตัวกรอง พร้อมจำนวนทั้งหมดที่ตรงเงื่อนไข
func (r *claimRepository) List(ctx context.Context, f domain.ClaimFilter) ([]domain.ExpenseClaim, int64, error) {
	q := r.db.WithContext(ctx).Model(&domain.ExpenseClaim{})
	if f.OwnerID != 0 {
		q = q.Where("owner_id = ?", f.OwnerID)
	}
	if f.ManagerID != 0 {
		// subquery: id ของลูกทีมทุกคนของหัวหน้าคนนี้
		team := r.db.WithContext(ctx).Model(&domain.User{}).Select("id").Where("manager_id = ?", f.ManagerID)
		q = q.Where("owner_id IN (?)", team)
	}
	if f.Status != "" {
		q = q.Where("status = ?", f.Status)
	}
	q = q.Session(&gorm.Session{}) // ใช้เงื่อนไขชุดเดียวกันได้ 2 query โดยไม่ปนกัน
	// query ที่ 1: นับทุกใบที่ตรงเงื่อนไข (ไม่ใช่แค่หน้านี้) ใช้บอกว่ามีทั้งหมดกี่ใบ
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	// query ที่ 2: ดึงเฉพาะหน้านี้ เรียงใบใหม่สุดก่อน แล้ว Preload ดึงรายการของทุกใบในครั้งเดียว (กัน N+1)
	// เริ่มด้วย slice ว่าง หน้าที่ไม่มีข้อมูลจะได้ JSON เป็น [] ไม่ใช่ null
	claims := []domain.ExpenseClaim{}
	err := q.Preload("Items", func(db *gorm.DB) *gorm.DB { return db.Order("id") }).
		// Limit = เอากี่ใบ, Offset = ข้ามกี่ใบ, Find = ดึงจริงแล้วใส่ลง claims
		Order("id DESC").Limit(f.Limit).Offset(f.Offset).Find(&claims).Error
	// คืนใบในหน้านี้ จำนวนทั้งหมด และ error (nil ถ้าสำเร็จ)
	return claims, total, err
}

// ReplaceItems ล็อกใบ → ลบรายการเดิมทั้งหมด → เพิ่มชุดใหม่ → คำนวณยอดรวมใหม่ ใน transaction เดียว
func (r *claimRepository) ReplaceItems(ctx context.Context, claimID uint, items []domain.ExpenseItem) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := lockEditableClaim(tx, claimID); err != nil {
			return err
		}
		if err := tx.Where("claim_id = ?", claimID).Delete(&domain.ExpenseItem{}).Error; err != nil {
			return err
		}
		if len(items) > 0 {
			for i := range items {
				items[i].ClaimID = claimID
			}
			if err := tx.Create(&items).Error; err != nil {
				return err
			}
		}
		return recalcTotal(tx, claimID)
	})
}
