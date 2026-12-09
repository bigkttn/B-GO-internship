package main

import (
	"context"
	"log"
	"os"

	"expenseapp/domain"
	"expenseapp/handler"
	"expenseapp/repository"
	"expenseapp/service"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/recover" //
	"github.com/joho/godotenv"
	"github.com/shopspring/decimal"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func uintPtr(v uint) *uint { return &v }

var seedUsers = []domain.User{
	{ID: 1, Name: "Somchai", Email: "somchai@example.com", Role: domain.RoleEmployee, ManagerID: uintPtr(3)},
	{ID: 2, Name: "Somying", Email: "somying@example.com", Role: domain.RoleEmployee, ManagerID: uintPtr(4)},
	{ID: 3, Name: "Manee", Email: "manee@example.com", Role: domain.RoleManager},
	{ID: 4, Name: "Mana", Email: "mana@example.com", Role: domain.RoleManager},
	{ID: 5, Name: "Fah", Email: "fah@example.com", Role: domain.RoleFinance},
	{ID: 6, Name: "Fon", Email: "fon@example.com", Role: domain.RoleFinance},
	{ID: 7, Name: "Fontify", Email: "fontify@example.com", Role: domain.RoleFinance},
}

var seedCategory = []domain.Category{
	{Name: "ค่าเดินทาง"},
	{Name: "ค่าอาหาร"},
	{Name: "ค่าที่พัก"},
}

func main() {
	_ = godotenv.Load()

	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("DATABASE_URL is required")
	}

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatalf("connect database: %v", err)
	}

	if err := db.AutoMigrate(&domain.User{}, &domain.Category{}, &domain.ExpenseClaim{}, &domain.ExpenseItem{}, &domain.ExpenseAction{}); err != nil {
		log.Fatalf("auto migrate: %v", err)
	}

	ctx := context.Background()

	//user
	userRepo := repository.NewUserRepository(db)
	if err := userRepo.Seed(ctx, seedUsers); err != nil {
		log.Fatalf("seed users: %v", err)
	}
	userSvc := service.NewUserService(userRepo)

	//หมวดหมู่ของ item
	categoryRepo := repository.NewCategoryRepository(db)
	if err := categoryRepo.Seed(context.Background(), seedCategory); err != nil {
		log.Fatalf("seed categories:%v", err)
	}
	categorySvc := service.NewCategoryService(categoryRepo)
	categoryHandler := handler.NewCategoryHandler(categorySvc)

	//การสร้างใบเบิกกับ item
	claimRepo := repository.NewClaimRepository(db)
	claimSvc := service.NewClaimService(claimRepo, categoryRepo)
	claimHandler := handler.NewClaimHandler(claimSvc)

	//ประวัติ
	err = repository.SeedClaimsOnce(ctx, db, func(claims domain.ClaimRepository, categories domain.CategoryRepository) error {
		return seedClaimData(ctx, service.NewClaimService(claims, categories))
	})
	if err != nil {
		log.Fatalf("seed claims: %v", err)
	}

	decimal.MarshalJSONWithoutQuotes = true

	// บอก Fiber ว่าเวลามี error ให้ใช้ฟังก์ชันของเราแทนตัวเริ่มต้น
	app := fiber.New(fiber.Config{ErrorHandler: handler.ErrorHandler})
	//	ถ้าโค้ดเกิด panic (เช่น เข้าถึง pointer ที่เป็น nil) ปกติทั้งเซิร์ฟเวอร์จะล่ม recover จะดักไว้แล้วแปลงเป็น error ส่งให้ ErrorHandler ตอบ 500 เซิร์ฟเวอร์จึงทำงานต่อได้
	app.Use(recover.New())

	// ต้องลงทะเบียนก่อน Group ที่มี Auth: Fiber จับ route ตามลำดับที่ลงทะเบียน
	userHandler := handler.NewUserHandler(userSvc)
	app.Get("/api/v1/users", userHandler.List)
	api := app.Group("/api/v1", handler.Auth(userSvc))

	api.Get("/categories", categoryHandler.List)

	api.Get("/me", handler.Me)

	api.Post("/claims", claimHandler.Create)
	api.Get("/claims/:id", claimHandler.Get)
	api.Post("/claims/:id/items", claimHandler.AddItem)
	api.Put("/claims/:id/items", claimHandler.ReplaceItems)
	api.Put("/claims/:id/items/:itemId", claimHandler.UpdateItem)
	api.Delete("/claims/:id/items/:itemId", claimHandler.DeleteItem)
	api.Delete("/claims/:id", claimHandler.Delete)

	api.Post("/claims/:id/submit", claimHandler.Submit)
	api.Post("/claims/:id/approve", claimHandler.Approve)
	api.Post("/claims/:id/reject", claimHandler.Reject)
	api.Post("/claims/:id/return", claimHandler.Return)
	api.Get("/claims/:id/actions", claimHandler.ListActions)
	api.Get("/claims", claimHandler.List)

	log.Fatal(app.Listen(":8080"))
}
