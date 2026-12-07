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
