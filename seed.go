package main

import (
	"context"
	"time"

	"expenseapp/domain"
	"expenseapp/repository"
	"expenseapp/service"

	"github.com/shopspring/decimal"
	"gorm.io/gorm"
)

type seedItem struct {
	categoryID uint
	amount     string
	day        int
	desc       string
}

type seedStep struct {
	actorID uint
	action  string
	reason  string
}

type seedClaim struct {
	ownerID uint
	items   []seedItem
	steps   []seedStep
}

// ใบตัวอย่าง 1 ใบต่อ 1 สถานะ (ใบที่ 7 คือเส้นทางยาวที่ผ่าน finance)
// owner 1 มีหัวหน้าคือ 3, owner 2 มีหัวหน้าคือ 4
var seedClaims = []seedClaim{
	{ownerID: 1, items: []seedItem{{1, "350.00", 1, "ค่าแท็กซี่ไปพบลูกค้า"}, {2, "180.50", 1, "ค่าอาหารกลางวันกับลูกค้า"}}}, // draft
	{ownerID: 1, items: []seedItem{{1, "1200.00", 2, "ค่าเดินทางไปสาขาชลบุรี"}},
		steps: []seedStep{{1, domain.ActionSubmit, ""}}}, // pending_manager
	{ownerID: 2, items: []seedItem{{3, "4500.00", 3, "ค่าที่พักสัมมนา 3 คืน"}, {1, "2800.00", 3, "ค่าตั๋วเครื่องบิน"}},
		steps: []seedStep{{2, domain.ActionSubmit, ""}, {4, domain.ActionApprove, ""}}}, // pending_finance
	{ownerID: 1, items: []seedItem{{2, "650.00", 4, "ค่าอาหารประชุมทีม"}},
		steps: []seedStep{{1, domain.ActionSubmit, ""}, {3, domain.ActionApprove, ""}}}, // approved (ไม่เกิน 5,000)
	{ownerID: 2, items: []seedItem{{2, "3200.00", 5, "ค่าเลี้ยงสังสรรค์"}},
		steps: []seedStep{{2, domain.ActionSubmit, ""}, {4, domain.ActionReject, "ไม่ใช่ค่าใช้จ่ายของงาน"}}}, // rejected
	{ownerID: 1, items: []seedItem{{1, "900.00", 6, "ค่าน้ำมันรถ"}},
		steps: []seedStep{{1, domain.ActionSubmit, ""}, {3, domain.ActionReturn, "กรุณาแนบรายละเอียดเส้นทาง"}}}, // returned
	{ownerID: 2, items: []seedItem{{3, "6000.00", 7, "ค่าที่พักอบรมต่างจังหวัด"}},
		steps: []seedStep{{2, domain.ActionSubmit, ""}, {4, domain.ActionApprove, ""}, {5, domain.ActionApprove, ""}}}, // approved (ผ่าน finance)
}

// seedClaimData สร้างใบตัวอย่างผ่าน service จริง ประวัติและยอดรวมจึงถูกตามกฎเสมอ
// ทำใน transaction เดียว: พังกลางทาง = ไม่มีอะไรถูกบันทึก
func seedClaimData(ctx context.Context, db *gorm.DB) error {
	return db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var n int64
		if err := tx.Model(&domain.ExpenseClaim{}).Count(&n).Error; err != nil {
			return err
		}
		if n > 0 {
			return nil // shortcut: seed เฉพาะตอนตารางว่าง ถ้าอยาก seed ใหม่ให้ล้างฐานข้อมูลก่อน
		}

		svc := service.NewClaimService(repository.NewClaimRepository(tx), repository.NewCategoryRepository(tx))
		users := map[uint]domain.User{}
		for _, u := range seedUsers {
			users[u.ID] = u
		}

		for _, sc := range seedClaims {
			claim, err := svc.Create(ctx, users[sc.ownerID])
			if err != nil {
				return err
			}
			for _, it := range sc.items {
				item := domain.ExpenseItem{
					CategoryID:  it.categoryID,
					Amount:      decimal.RequireFromString(it.amount),
					ExpenseDate: domain.Date{Time: time.Date(2026, 12, it.day, 0, 0, 0, 0, time.UTC)},
					Description: it.desc,
				}
				if _, err := svc.AddItem(ctx, users[sc.ownerID], claim.ID, item); err != nil {
					return err
				}
			}
			for _, st := range sc.steps {
				var reason *string
				if st.reason != "" {
					reason = &st.reason
				}
				if _, err := svc.Act(ctx, users[st.actorID], claim.ID, st.action, reason); err != nil {
					return err
				}
			}

		}
		return nil
	})
}
