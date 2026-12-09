package service

import (
	"context"
	"errors"
	"testing"

	"expenseapp/domain"

	"github.com/shopspring/decimal"
)

type fakeClaimRepo struct {
	domain.ClaimRepository
	claim   domain.ExpenseClaim
	history []domain.ExpenseAction
}

func (f *fakeClaimRepo) FindByID(_ context.Context, id uint) (*domain.ExpenseClaim, error) {
	if id != f.claim.ID {
		return nil, domain.ErrNotFound
	}
	c := f.claim
	return &c, nil
}

// ChangeStatus เลียนแบบของจริง: decide คืน error = ไม่บันทึกอะไรเลย (rollback)
func (f *fakeClaimRepo) ChangeStatus(ctx context.Context, id uint, decide func(*domain.ExpenseClaim) (*domain.ExpenseAction, error)) error {
	c, err := f.FindByID(ctx, id)
	if err != nil {
		return err
	}
	action, err := decide(c)
	if err != nil {
		return err
	}
	f.claim = *c
	f.history = append(f.history, *action)
	return nil
}

var (
	bossID   = uint(3)
	owner    = domain.User{ID: 1, Role: domain.RoleEmployee, ManagerID: &bossID}
	stranger = domain.User{ID: 2, Role: domain.RoleEmployee}
	boss     = domain.User{ID: 3, Role: domain.RoleManager}
	otherMgr = domain.User{ID: 4, Role: domain.RoleManager}
	finance  = domain.User{ID: 5, Role: domain.RoleFinance}
)

func newClaim(status, total string) domain.ExpenseClaim {
	return domain.ExpenseClaim{
		ID: 1, OwnerID: owner.ID, Owner: &owner, Status: status,
		TotalAmount: decimal.RequireFromString(total),
		Items:       []domain.ExpenseItem{{ID: 1, ClaimID: 1}},
	}
}

func TestAct(t *testing.T) {
	tests := []struct {
		name    string
		status  string // สถานะก่อนทำ
		total   string
		user    domain.User
		action  string
		want    string // สถานะหลังทำ
		wantErr error
	}{
		// ผ่าน
		{"เจ้าของส่งใบ draft", domain.StatusDraft, "100", owner, domain.ActionSubmit, domain.StatusPendingManager, nil},
		{"เจ้าของส่งใบที่ถูกส่งกลับ", domain.StatusReturned, "100", owner, domain.ActionSubmit, domain.StatusPendingManager, nil},
		{"หัวหน้าอนุมัติ 5000 พอดี จบเลย", domain.StatusPendingManager, "5000", boss, domain.ActionApprove, domain.StatusApproved, nil},
		{"หัวหน้าอนุมัติ 5000.01 ต่อ finance", domain.StatusPendingManager, "5000.01", boss, domain.ActionApprove, domain.StatusPendingFinance, nil},
		{"finance อนุมัติ", domain.StatusPendingFinance, "6000", finance, domain.ActionApprove, domain.StatusApproved, nil},
		{"หัวหน้าปฏิเสธ", domain.StatusPendingManager, "100", boss, domain.ActionReject, domain.StatusRejected, nil},
		{"finance ส่งกลับให้แก้", domain.StatusPendingFinance, "6000", finance, domain.ActionReturn, domain.StatusReturned, nil},

		// ไม่มีสิทธิ์ (403)
		{"คนอื่นส่งใบแทนเจ้าของ", domain.StatusDraft, "100", stranger, domain.ActionSubmit, domain.StatusDraft, domain.ErrForbidden},
		{"เจ้าของอนุมัติใบตัวเอง", domain.StatusPendingManager, "100", owner, domain.ActionApprove, domain.StatusPendingManager, domain.ErrSelfApproval},
		{"หัวหน้าทีมอื่นอนุมัติ", domain.StatusPendingManager, "100", otherMgr, domain.ActionApprove, domain.StatusPendingManager, domain.ErrForbidden},

		// มีสิทธิ์ แต่สถานะไม่ให้ (409)
		{"finance อนุมัติก่อนหัวหน้า", domain.StatusPendingManager, "6000", finance, domain.ActionApprove, domain.StatusPendingManager, domain.ErrInvalidStatus},
		{"หัวหน้าอนุมัติซ้ำ", domain.StatusApproved, "100", boss, domain.ActionApprove, domain.StatusApproved, domain.ErrInvalidStatus},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// เตรียม
			repo := &fakeClaimRepo{claim: newClaim(tt.status, tt.total)}
			svc := NewClaimService(repo, nil)

			// ทำ
			_, err := svc.Act(context.Background(), tt.user, 1, tt.action, nil)

			// ตรวจ
			if !errors.Is(err, tt.wantErr) {
				t.Fatalf("error = %v, ต้องการ %v", err, tt.wantErr)
			}
			if repo.claim.Status != tt.want {
				t.Errorf("status = %s, ต้องการ %s", repo.claim.Status, tt.want)
			}
			if saved := len(repo.history) == 1; saved != (tt.wantErr == nil) {
				t.Errorf("บันทึกประวัติ = %v ทั้งที่ error = %v", saved, err)
			}
		}) // ปิด t.Run
	} // ปิด for
} // ปิด func TestAct

func TestGetPermission(t *testing.T) {
	tests := []struct {
		name    string
		user    domain.User
		wantErr error
	}{
		{"เจ้าของ", owner, nil},
		{"หัวหน้าโดยตรง", boss, nil},
		{"finance", finance, nil},
		{"พนักงานคนอื่น", stranger, domain.ErrForbidden},
		{"หัวหน้าทีมอื่น", otherMgr, domain.ErrForbidden},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			svc := NewClaimService(&fakeClaimRepo{claim: newClaim(domain.StatusDraft, "100")}, nil)

			_, err := svc.Get(context.Background(), tt.user, 1)

			if !errors.Is(err, tt.wantErr) {
				t.Errorf("error = %v, ต้องการ %v", err, tt.wantErr)
			}
		})
	}
}

func TestActSubmitEmptyClaim(t *testing.T) {
	claim := newClaim(domain.StatusDraft, "0")
	claim.Items = nil
	svc := NewClaimService(&fakeClaimRepo{claim: claim}, nil)

	_, err := svc.Act(context.Background(), owner, 1, domain.ActionSubmit, nil)

	if !errors.Is(err, domain.ErrEmptyClaim) {
		t.Fatalf("error = %v, ต้องการ ErrEmptyClaim", err)
	}
}

// ReplaceItems ของปลอม: แค่จำรายการชุดใหม่ไว้ให้ test ตรวจ
func (f *fakeClaimRepo) ReplaceItems(_ context.Context, _ uint, items []domain.ExpenseItem) error {
	f.claim.Items = items
	return nil
}

// fakeCategoryRepo มีเฉพาะหมวดที่อยู่ใน ids
type fakeCategoryRepo struct {
	domain.CategoryRepository
	ids map[uint]bool
}

func (f fakeCategoryRepo) Exists(_ context.Context, id uint) (bool, error) {
	return f.ids[id], nil
}

func TestReplaceItems(t *testing.T) {
	cats := fakeCategoryRepo{ids: map[uint]bool{1: true}}

	t.Run("คนอื่นแก้รายการในใบไม่ได้", func(t *testing.T) {
		repo := &fakeClaimRepo{claim: newClaim(domain.StatusDraft, "100")}
		svc := NewClaimService(repo, cats)

		_, err := svc.ReplaceItems(context.Background(), stranger, 1, []domain.ExpenseItem{{CategoryID: 1}})

		if !errors.Is(err, domain.ErrForbidden) {
			t.Fatalf("error = %v, ต้องการ ErrForbidden", err)
		}
		if repo.claim.Items[0].ID != 1 {
			t.Errorf("รายการถูกแทนที่ทั้งที่ไม่มีสิทธิ์")
		}
	})

	t.Run("หมวดไม่มีจริง บอกว่าผิดที่แถวไหน", func(t *testing.T) {
		repo := &fakeClaimRepo{claim: newClaim(domain.StatusDraft, "100")}
		svc := NewClaimService(repo, cats)

		_, err := svc.ReplaceItems(context.Background(), owner, 1, []domain.ExpenseItem{{CategoryID: 1}, {CategoryID: 99}})

		var fe *domain.FieldError
		if !errors.As(err, &fe) || fe.Field != "items.1.category_id" {
			t.Fatalf("error = %v, ต้องการ fieldError ที่ items.1.category_id", err)
		}
		if !errors.Is(err, domain.ErrCategoryNotFound) {
			t.Errorf("errors.Is ต้องยังเจอ ErrCategoryNotFound ผ่าน Unwrap")
		}
	})
}
