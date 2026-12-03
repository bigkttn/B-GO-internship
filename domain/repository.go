package domain

import "context"

type CategoryRepository interface {
	List(ctx context.Context) ([]Category, error)
	Seed(ctx context.Context, cats []Category) error
	Exists(ctx context.Context, id uint) (bool, error)
}

type UserRepository interface {
	FindByID(ctx context.Context, id uint) (*User, error)
	Seed(ctx context.Context, users []User) error
}

type ClaimRepository interface {
	Create(ctx context.Context, claim *ExpenseClaim) error
	FindByID(ctx context.Context, id uint) (*ExpenseClaim, error)
	AddItem(ctx context.Context, item *ExpenseItem) error
}
