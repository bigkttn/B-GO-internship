package domain

import (
	"context"
)

type CategoryRepository interface {
	List(ctx context.Context) ([]Category, error)
	Seed(ctx context.Context, cats []Category) error
	Exists(ctx context.Context, id uint) (bool, error)
}

type UserRepository interface {
	FindByID(ctx context.Context, id uint) (*User, error)
	Seed(ctx context.Context, users []User) error
	List(ctx context.Context) ([]User, error)
}

type ClaimRepository interface {
	Create(ctx context.Context, claim *ExpenseClaim) error
	FindByID(ctx context.Context, id uint) (*ExpenseClaim, error)
	AddItem(ctx context.Context, item *ExpenseItem) error
	UpdateItem(ctx context.Context, item *ExpenseItem) error
	DeleteItem(ctx context.Context, claimID, itemID uint) error
	Delete(ctx context.Context, claimID uint) error
	ChangeStatus(ctx context.Context, claimID uint, decide func(claim *ExpenseClaim) (*ExpenseAction, error)) error
	ListActions(ctx context.Context, claimID uint) ([]ExpenseAction, error)
	List(ctx context.Context, f ClaimFilter) ([]ExpenseClaim, int64, error)
	ReplaceItems(ctx context.Context, claimID uint, items []ExpenseItem) error
}
