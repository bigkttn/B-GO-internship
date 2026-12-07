package repository

import (
	"context"
	"expenseapp/domain"

	"gorm.io/gorm"
)

// SeedClaimsOnce เรียก seed เฉพาะตอนตารางใบเบิกยังว่าง
// repository ที่ส่งให้ seed ใช้ transaction เดียวกัน: พังกลางทาง = ไม่มีอะไรถูกบันทึก
func SeedClaimsOnce(ctx context.Context, db *gorm.DB, seed func(claims domain.ClaimRepository, categories domain.CategoryRepository) error) error {
	return db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var n int64
		if err := tx.Model(&domain.ExpenseClaim{}).Count(&n).Error; err != nil {
			return err
		}
		if n > 0 {
			return nil // shortcut: seed เฉพาะตอนตารางว่าง ถ้าอยาก seed ใหม่ให้ล้างฐานข้อมูลก่อน
		}
		return seed(NewClaimRepository(tx), NewCategoryRepository(tx))
	})
}
