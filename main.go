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
	"github.com/joho/godotenv"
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
}

var seed = []domain.Category{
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

	if err := db.AutoMigrate(&domain.User{}, &domain.Category{}); err != nil {
		log.Fatalf("auto migrate: %v", err)
	}

	ctx := context.Background()

	userRepo := repository.NewUserRepository(db)
	if err := userRepo.Seed(ctx, seedUsers); err != nil {
		log.Fatalf("seed users: %V", err)
	}
	userSvc := service.NewUserService(userRepo)

	categoryRepo := repository.NewCategoryRepository(db)
	// seed := []domain.Category{{Name: "ค่าเดินทาง"}, {Name: "ค่าอาหาร"}, {Name: "ค่าที่พัก"}}
	if err := categoryRepo.Seed(context.Background(), seed); err != nil {
		log.Fatalf("seed categories:%v", err)
	}
	categorySvc := service.NewCategoryService(categoryRepo)
	categoryHandler := handler.NewCategoryHandler(categorySvc)

	app := fiber.New()

	api := app.Group("/api/v1", handler.Auth(userSvc))

	api.Get("/categories", categoryHandler.List)

	api.Get("/me", handler.Me)

	log.Fatal(app.Listen(":8080"))
}
