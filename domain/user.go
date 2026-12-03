package domain

import "time"

const (
	RoleEmployee = "employee"
	RoleManager  = "manager"
	RoleFinance  = "finance"
)

type User struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"type:varchar(100);not null;" json:"name"`
	Email     string    `gorm:"type:varchar(255);not null;uniqueIndex" json:"email"`
	Role      string    `gorm:"type:varchar(20);not null;check:role IN ('employee','manager','finance')" json:"role"`
	ManagerID *uint     `gorm:"index;check:manager_id <> id AND (role <> 'employee' OR manager_id IS NOT NULL)" json:"manager_id"`
	Manager   *User     `gorm:"foreignKey:ManagerID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT" json:"-"`
	CreatedAt time.Time `gorm:"not null" json:"created_at"`
	UpdatedAt time.Time `gorm:"not null" json:"updated_at"`
}
