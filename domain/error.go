package domain

import "errors"

var (
	ErrNotFound         = errors.New("not found")
	ErrForbidden        = errors.New("forbidden")
	ErrSelfApproval     = errors.New("cannot approve own claim")
	ErrInvalidStatus    = errors.New("claim status does not allow this action")
	ErrEmptyClaim       = errors.New("claim has no items")
	ErrCategoryNotFound = errors.New("category not found")
	ErrTotalTooLarge    = errors.New("claim total exceeds limit")
)

// FieldError บอกว่า Err เกิดจากค่าใน field ไหนของ request เช่น "items.1.category_id"
// มี Unwrap จึงยังใช้ errors.Is(err, ErrCategoryNotFound) ได้เหมือนเดิม
type FieldError struct {
	Field string
	Err   error
}

func (e *FieldError) Error() string { return e.Field + ": " + e.Err.Error() }
func (e *FieldError) Unwrap() error { return e.Err }
