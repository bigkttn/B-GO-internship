package domain

import "context"

type CategoryRepository interface {
	List(ctx context.Context) ([]Category, error)
	Seed(ctx context.Context, cats []Category) error
}

type UserRepository interface {
	FindByID(ctx context.Context, id uint) (*User, error)
	Seed(ctx context.Context, users []User) error
}
