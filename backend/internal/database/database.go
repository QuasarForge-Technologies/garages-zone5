package database

import (
	"fmt"
	"log"
	"os"
	"strings"

	"garages-zone5-backend/internal/config"
	"garages-zone5-backend/internal/modules/activity"
	"garages-zone5-backend/internal/modules/applications"
	"garages-zone5-backend/internal/modules/finance"
	"garages-zone5-backend/internal/modules/members"
	"garages-zone5-backend/internal/modules/plots"
	"garages-zone5-backend/internal/modules/users"
	"garages-zone5-backend/internal/modules/workshops"

	"github.com/glebarez/sqlite"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func Connect(cfg *config.Config) (*gorm.DB, error) {
	var dialector gorm.Dialector

	logLevel := logger.Warn
	if cfg.Env == "development" {
		logLevel = logger.Info
	}

	gormCfg := &gorm.Config{
		Logger: logger.Default.LogMode(logLevel),
	}

	switch cfg.DBDriver {
	case "postgres":
		// Hosts such as Railway provide a single DATABASE_URL; use it when present.
		if url := strings.TrimSpace(os.Getenv("DATABASE_URL")); url != "" {
			dialector = postgres.Open(url)
			log.Println("Connecting to PostgreSQL using DATABASE_URL...")
		} else {
			dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=%s",
				cfg.DBHost, cfg.DBUser, cfg.DBPassword, cfg.DBName, cfg.DBPort, cfg.DBSSLMode)
			dialector = postgres.Open(dsn)
			log.Printf("Connecting to PostgreSQL at %s:%s/%s...\n", cfg.DBHost, cfg.DBPort, cfg.DBName)
		}
	case "sqlite":
		fallthrough
	default:
		dbPath := cfg.DBName
		if dbPath == "" {
			dbPath = "garages.db"
		}
		// SQLite allows one writer at a time. A busy timeout makes a writer wait for the lock
		// instead of failing with "database is locked" when payments arrive together.
		dialector = sqlite.Open(dbPath + "?_pragma=busy_timeout(5000)&_pragma=foreign_keys(1)")
		log.Printf("Connecting to SQLite database at '%s'...\n", dbPath)
	}

	db, err := gorm.Open(dialector, gormCfg)
	if err != nil {
		return nil, fmt.Errorf("failed to open database: %w", err)
	}

	if cfg.DBDriver != "postgres" {
		// A single SQLite connection serialises writes within this process, so concurrent
		// requests queue rather than contend for the file lock.
		sqlDB, err := db.DB()
		if err != nil {
			return nil, fmt.Errorf("failed to access database handle: %w", err)
		}
		sqlDB.SetMaxOpenConns(1)
	}

	// Auto-migrate all entities
	if err := AutoMigrate(db); err != nil {
		return nil, fmt.Errorf("database migration failed: %w", err)
	}

	// Demo records are for development only. A production database starts empty so that
	// no sample members, bills or payments can appear in the association's books.
	if cfg.Env != "production" {
		if err := Seed(db); err != nil {
			log.Printf("Warning: failed to seed initial data: %v\n", err)
		}
	}

	return db, nil
}

func AutoMigrate(db *gorm.DB) error {
	log.Println("Running database migrations...")
	return db.AutoMigrate(
		&users.User{},
		&members.Member{},
		&workshops.Workshop{},
		&applications.Application{},
		&plots.Plot{},
		&finance.Bill{},
		&finance.Payment{},
		&activity.Activity{},
	)
}

func ResetAndSeed(db *gorm.DB) error {
	// Clear all existing data
	db.Exec("DELETE FROM activities")
	db.Exec("DELETE FROM payments")
	db.Exec("DELETE FROM bills")
	db.Exec("DELETE FROM plots")
	db.Exec("DELETE FROM applications")
	db.Exec("DELETE FROM members")
	db.Exec("DELETE FROM workshops")
	// User accounts are intentionally not touched: they are managed with cmd/createuser.

	return Seed(db)
}

// Seed populates demo domain records on a fresh database. It never creates user
// accounts: login credentials are provisioned explicitly with cmd/createuser.
func Seed(db *gorm.DB) error {
	var workshopCount int64
	db.Model(&workshops.Workshop{}).Count(&workshopCount)
	if workshopCount > 0 {
		return nil // already seeded
	}

	log.Println("Seeding rich GNAG Zone 5 database records...")

	// 1. Workshops
	initialWorkshops := []workshops.Workshop{
		{
			ID:             "SHOP-101",
			Name:           "Zone 5 Precision Auto Engineers",
			Location:       "Plot 14, Light Industrial Area, Kokompe",
			Specialization: "Engine Overhaul & Transmissions",
			Capacity:       20,
			ContactPerson:  "Master Yaw Darko",
			ContactPhone:   "+233 24 411 2233",
			Status:         "Active",
		},
		{
			ID:             "SHOP-102",
			Name:           "Apex Auto Electrical & Diagnostics",
			Location:       "Plot 22, Zone 5 South Boulevard",
			Specialization: "Auto Electrical & ECU Diagnostics",
			Capacity:       15,
			ContactPerson:  "Emmanuel Dankyi",
			ContactPhone:   "+233 20 876 5432",
			Status:         "Active",
		},
		{
			ID:             "SHOP-103",
			Name:           "Speedway Body Works & Oven Spraying",
			Location:       "Plot 31, Zone 5 Central Loop",
			Specialization: "Body Rebuilding & Oven Spraying",
			Capacity:       25,
			ContactPerson:  "Salifu Adams",
			ContactPhone:   "+233 55 332 1199",
			Status:         "Active",
		},
		{
			ID:             "SHOP-104",
			Name:           "Golden Star Diesel & Fuel Injection",
			Location:       "Plot 08, Heavy Commercial Yard",
			Specialization: "Diesel Injection Pumps & Turbos",
			Capacity:       18,
			ContactPerson:  "Alhaji Mustapha Iddrisu",
			ContactPhone:   "+233 24 990 4455",
			Status:         "Active",
		},
		{
			ID:             "SHOP-105",
			Name:           "Pioneer Wheel Alignment & Suspension",
			Location:       "Plot 45, North Gate Cluster",
			Specialization: "Computerized Alignment & Under-chassis",
			Capacity:       12,
			ContactPerson:  "Kwabena Antwi",
			ContactPhone:   "+233 27 654 3210",
			Status:         "Active",
		},
		{
			ID:             "SHOP-106",
			Name:           "CoolBreeze Auto Climate Systems",
			Location:       "Plot 19, Service Lane B",
			Specialization: "Vehicle AC & Cooling Systems",
			Capacity:       10,
			ContactPerson:  "Francisca Osei",
			ContactPhone:   "+233 50 112 3344",
			Status:         "Active",
		},
	}
	db.Create(&initialWorkshops)

	// 3. Members
	initialMembers := []members.Member{
		{
			ID:                    "MEM-202601",
			MemberNo:              "GNAG-Z5-2026-0001",
			Name:                  "Master Yaw Darko",
			Phone:                 "+233 24 411 2233",
			Email:                 "yaw.darko@gnagzone5.org",
			WorkshopID:            "SHOP-101",
			Chapter:               "Heavy Duty & Commercial",
			Specialization:        "Engine Mechanics",
			Joined:                "2023-01-15",
			Status:                "Active",
			NextOfKinName:         "Abena Darko",
			NextOfKinRelationship: "Spouse",
			NextOfKinPhone:        "+233 24 998 8776",
		},
		{
			ID:                    "MEM-202602",
			MemberNo:              "GNAG-Z5-2026-0002",
			Name:                  "Emmanuel Dankyi",
			Phone:                 "+233 20 876 5432",
			Email:                 "emmanuel.dankyi@gnagzone5.org",
			WorkshopID:            "SHOP-102",
			Chapter:               "Electrical & Electronics",
			Specialization:        "Auto Electrical & ECU",
			Joined:                "2023-04-10",
			Status:                "Active",
			NextOfKinName:         "Grace Dankyi",
			NextOfKinRelationship: "Sister",
			NextOfKinPhone:        "+233 20 123 4567",
		},
		{
			ID:                    "MEM-202603",
			MemberNo:              "GNAG-Z5-2026-0003",
			Name:                  "Salifu Adams",
			Phone:                 "+233 55 332 1199",
			Email:                 "salifu.adams@gnagzone5.org",
			WorkshopID:            "SHOP-103",
			Chapter:               "Body Works & Fabrication",
			Specialization:        "Spraying & Metal Works",
			Joined:                "2023-08-20",
			Status:                "Active",
			NextOfKinName:         "Amina Adams",
			NextOfKinRelationship: "Spouse",
			NextOfKinPhone:        "+233 55 990 0112",
		},
		{
			ID:                    "MEM-202604",
			MemberNo:              "GNAG-Z5-2026-0004",
			Name:                  "Alhaji Mustapha Iddrisu",
			Phone:                 "+233 24 990 4455",
			Email:                 "mustapha.iddrisu@gnagzone5.org",
			WorkshopID:            "SHOP-104",
			Chapter:               "Diesel Injection & Turbos",
			Specialization:        "High Pressure Pump Calibration",
			Joined:                "2023-09-01",
			Status:                "Active",
			NextOfKinName:         "Zainab Iddrisu",
			NextOfKinRelationship: "Spouse",
			NextOfKinPhone:        "+233 24 887 6655",
		},
		{
			ID:                    "MEM-202605",
			MemberNo:              "GNAG-Z5-2026-0005",
			Name:                  "Kwabena Antwi",
			Phone:                 "+233 27 654 3210",
			Email:                 "kwabena.antwi@gnagzone5.org",
			WorkshopID:            "SHOP-105",
			Chapter:               "Suspension & Under-chassis",
			Specialization:        "Wheel Alignment & Suspension",
			Joined:                "2023-11-12",
			Status:                "Active",
			NextOfKinName:         "Peter Antwi",
			NextOfKinRelationship: "Brother",
			NextOfKinPhone:        "+233 27 112 4499",
		},
		{
			ID:                    "MEM-202606",
			MemberNo:              "GNAG-Z5-2026-0006",
			Name:                  "Francisca Osei",
			Phone:                 "+233 50 112 3344",
			Email:                 "francisca.osei@gnagzone5.org",
			WorkshopID:            "SHOP-106",
			Chapter:               "Auto Climate & Cooling",
			Specialization:        "AC Refrigeration & Compressors",
			Joined:                "2024-01-08",
			Status:                "Active",
			NextOfKinName:         "Isaac Osei",
			NextOfKinRelationship: "Father",
			NextOfKinPhone:        "+233 50 889 0011",
		},
		{
			ID:                    "MEM-202607",
			MemberNo:              "GNAG-Z5-2026-0007",
			Name:                  "Joseph Tetteh",
			Phone:                 "+233 24 334 5566",
			Email:                 "joseph.tetteh@gnagzone5.org",
			WorkshopID:            "SHOP-101",
			Chapter:               "Heavy Duty & Commercial",
			Specialization:        "Hydraulics & Heavy Pneumatics",
			Joined:                "2024-02-14",
			Status:                "Active",
			NextOfKinName:         "Comfort Tetteh",
			NextOfKinRelationship: "Mother",
			NextOfKinPhone:        "+233 24 445 6677",
		},
		{
			ID:                    "MEM-202608",
			MemberNo:              "GNAG-Z5-2026-0008",
			Name:                  "Samuel Mensah",
			Phone:                 "+233 26 778 9900",
			Email:                 "samuel.mensah@gnagzone5.org",
			WorkshopID:            "SHOP-102",
			Chapter:               "Electrical & Electronics",
			Specialization:        "Transponder Key & Immobilizer",
			Joined:                "2024-03-01",
			Status:                "Active",
			NextOfKinName:         "Doris Mensah",
			NextOfKinRelationship: "Spouse",
			NextOfKinPhone:        "+233 26 223 3445",
		},
		{
			ID:                    "MEM-202609",
			MemberNo:              "GNAG-Z5-2026-0009",
			Name:                  "Ibrahim Sulemana",
			Phone:                 "+233 54 887 1122",
			Email:                 "ibrahim.sule@gnagzone5.org",
			WorkshopID:            "SHOP-103",
			Chapter:               "Body Works & Fabrication",
			Specialization:        "Chassis Straightening & Welding",
			Joined:                "2024-04-18",
			Status:                "Active",
			NextOfKinName:         "Fatima Sulemana",
			NextOfKinRelationship: "Daughter",
			NextOfKinPhone:        "+233 54 331 9988",
		},
		{
			ID:                    "MEM-202610",
			MemberNo:              "GNAG-Z5-2026-0010",
			Name:                  "Daniel Addo",
			Phone:                 "+233 20 667 8899",
			Email:                 "daniel.addo@gnagzone5.org",
			WorkshopID:            "SHOP-105",
			Chapter:               "Suspension & Under-chassis",
			Specialization:        "Steering Racks & Power Steering",
			Joined:                "2024-05-22",
			Status:                "Active",
			NextOfKinName:         "Beatrice Addo",
			NextOfKinRelationship: "Spouse",
			NextOfKinPhone:        "+233 20 998 7766",
		},
	}
	db.Create(&initialMembers)

	// 4. Applications
	initialApps := []applications.Application{
		{
			ID:                    "APP-202601",
			Applicant:             "Kwadwo Asare",
			Phone:                 "+233 24 554 3322",
			Email:                 "k.asare@example.com",
			WorkshopID:            "SHOP-101",
			Chapter:               "Engine Reconditioning",
			Specialization:        "Diesel Fuel Injection Specialist",
			Status:                "Pending review",
			Submitted:             "2026-03-01",
			NextOfKinName:         "Akua Asare",
			NextOfKinRelationship: "Sister",
			NextOfKinPhone:        "+233 24 778 9900",
		},
		{
			ID:                    "APP-202602",
			Applicant:             "Richard Koomson",
			Phone:                 "+233 26 778 9900",
			Email:                 "r.koomson@example.com",
			WorkshopID:            "SHOP-102",
			Chapter:               "Electrical & Electronics",
			Specialization:        "Transponder Key & Immobilizer",
			Status:                "Approved",
			Submitted:             "2026-02-15",
			DecisionDate:          "2026-02-20",
			DecisionReason:        "Full qualification verified and registered as Member MEM-202608",
			MemberID:              "MEM-202608",
			NextOfKinName:         "Doris Mensah",
			NextOfKinRelationship: "Spouse",
			NextOfKinPhone:        "+233 26 223 3445",
		},
		{
			ID:                    "APP-202603",
			Applicant:             "Mohammed Nurudeen",
			Phone:                 "+233 55 441 2233",
			Email:                 "m.nurudeen@example.com",
			WorkshopID:            "SHOP-103",
			Chapter:               "Body Works & Fabrication",
			Specialization:        "Custom Oven Painting",
			Status:                "Pending review",
			Submitted:             "2026-03-12",
			NextOfKinName:         "Khadija Nurudeen",
			NextOfKinRelationship: "Spouse",
			NextOfKinPhone:        "+233 55 998 7766",
		},
		{
			ID:                    "APP-202604",
			Applicant:             "Eric Baah",
			Phone:                 "+233 24 112 9988",
			Email:                 "eric.baah@example.com",
			WorkshopID:            "SHOP-104",
			Chapter:               "Heavy Commercial",
			Specialization:        "Pneumatic Air Brakes",
			Status:                "Rejected",
			Submitted:             "2026-01-20",
			DecisionDate:          "2026-01-25",
			DecisionReason:        "Workshop safety equipment certification incomplete",
			NextOfKinName:         "Mary Baah",
			NextOfKinRelationship: "Spouse",
			NextOfKinPhone:        "+233 24 554 4332",
		},
	}
	db.Create(&initialApps)

	// 5. Plots
	initialPlots := []plots.Plot{
		{
			ID:          "PL-A01",
			Location:    "Northern Perimeter, Main Access Road",
			Zone:        "Zone 5 Commercial Strip",
			Dimensions:  "100ft x 80ft",
			Status:      "Allocated",
			MemberID:    "MEM-202601",
			AllocatedOn: "2023-02-01",
		},
		{
			ID:          "PL-A02",
			Location:    "Zone 5 South Gate Sector",
			Zone:        "Zone 5 Electrical Cluster",
			Dimensions:  "80ft x 80ft",
			Status:      "Allocated",
			MemberID:    "MEM-202602",
			AllocatedOn: "2023-05-15",
		},
		{
			ID:          "PL-A03",
			Location:    "Central Boulevard Lot 3",
			Zone:        "Zone 5 Body Works & Spraying",
			Dimensions:  "120ft x 90ft",
			Status:      "Owned",
			MemberID:    "MEM-202603",
			AllocatedOn: "2023-09-01",
		},
		{
			ID:          "PL-B10",
			Location:    "Eastern Workshop Extension",
			Zone:        "Zone 5 Heavy Machinery",
			Dimensions:  "120ft x 100ft",
			Status:      "Available",
			MemberID:    "",
			AllocatedOn: "",
		},
		{
			ID:          "PL-B11",
			Location:    "Eastern Workshop Extension",
			Zone:        "Zone 5 Heavy Machinery",
			Dimensions:  "120ft x 100ft",
			Status:      "Available",
			MemberID:    "",
			AllocatedOn: "",
		},
		{
			ID:          "PL-C05",
			Location:    "North Gate Service Lane",
			Zone:        "Zone 5 Alignment & Suspension",
			Dimensions:  "90ft x 75ft",
			Status:      "Allocated",
			MemberID:    "MEM-202605",
			AllocatedOn: "2023-11-20",
		},
		{
			ID:          "PL-C06",
			Location:    "North Gate Service Lane",
			Zone:        "Zone 5 Climate Systems",
			Dimensions:  "90ft x 75ft",
			Status:      "Available",
			MemberID:    "",
			AllocatedOn: "",
		},
		{
			ID:          "PL-D12",
			Location:    "West Boundary Storage Yard",
			Zone:        "Zone 5 General Inventory",
			Dimensions:  "150ft x 100ft",
			Status:      "Available",
			MemberID:    "",
			AllocatedOn: "",
		},
	}
	db.Create(&initialPlots)

	// 6. Bills & Payments
	initialBills := []finance.Bill{
		{
			ID:          "BL-202601",
			MemberID:    "MEM-202601",
			MemberName:  "Master Yaw Darko",
			Description: "Annual Zonal Association Dues 2026",
			Amount:      1200.00,
			Paid:        1200.00,
			Issued:      "2026-01-05",
			Due:         "2026-03-31",
			Status:      "Paid",
		},
		{
			ID:          "BL-202602",
			MemberID:    "MEM-202602",
			MemberName:  "Emmanuel Dankyi",
			Description: "Annual Zonal Association Dues 2026",
			Amount:      1200.00,
			Paid:        600.00,
			Issued:      "2026-01-05",
			Due:         "2026-03-31",
			Status:      "Partially paid",
		},
		{
			ID:          "BL-202603",
			MemberID:    "MEM-202603",
			MemberName:  "Salifu Adams",
			Description: "Workshop Sanitation & Security Levy Q1",
			Amount:      350.00,
			Paid:        350.00,
			Issued:      "2026-02-01",
			Due:         "2026-04-15",
			Status:      "Paid",
		},
		{
			ID:          "BL-202604",
			MemberID:    "MEM-202604",
			MemberName:  "Alhaji Mustapha Iddrisu",
			Description: "Heavy Commercial Yard Allocation Levy",
			Amount:      2500.00,
			Paid:        2500.00,
			Issued:      "2026-01-10",
			Due:         "2026-02-28",
			Status:      "Paid",
		},
		{
			ID:          "BL-202605",
			MemberID:    "MEM-202605",
			MemberName:  "Kwabena Antwi",
			Description: "Annual Zonal Association Dues 2026",
			Amount:      1200.00,
			Paid:        0.00,
			Issued:      "2026-01-15",
			Due:         "2026-04-30",
			Status:      "Pending",
		},
		{
			ID:          "BL-202606",
			MemberID:    "MEM-202606",
			MemberName:  "Francisca Osei",
			Description: "Annual Zonal Association Dues 2026",
			Amount:      1200.00,
			Paid:        1200.00,
			Issued:      "2026-01-15",
			Due:         "2026-03-31",
			Status:      "Paid",
		},
		{
			ID:          "BL-202607",
			MemberID:    "MEM-202607",
			MemberName:  "Joseph Tetteh",
			Description: "Welfare & Emergency Relief Fund Levy",
			Amount:      200.00,
			Paid:        0.00,
			Issued:      "2026-01-01",
			Due:         "2026-02-15",
			Status:      "Overdue",
		},
		{
			ID:          "BL-202608",
			MemberID:    "MEM-202608",
			MemberName:  "Samuel Mensah",
			Description: "Annual Zonal Association Dues 2026",
			Amount:      1200.00,
			Paid:        400.00,
			Issued:      "2026-02-01",
			Due:         "2026-05-31",
			Status:      "Partially paid",
		},
	}
	db.Create(&initialBills)

	initialPayments := []finance.Payment{
		{
			ID:           "PAY-202601",
			ReceiptNo:    "REC-0001",
			BillID:       "BL-202601",
			MemberID:     "MEM-202601",
			Amount:       1200.00,
			Date:         "2026-01-18",
			Method:       "Mobile Money",
			Verification: "MTN MoMo Ref: 489302198",
		},
		{
			ID:           "PAY-202602",
			ReceiptNo:    "REC-0002",
			BillID:       "BL-202602",
			MemberID:     "MEM-202602",
			Amount:       600.00,
			Date:         "2026-02-04",
			Method:       "Bank Transfer",
			Verification: "GCB Bank Ref: TR-984210",
		},
		{
			ID:           "PAY-202603",
			ReceiptNo:    "REC-0003",
			BillID:       "BL-202603",
			MemberID:     "MEM-202603",
			Amount:       350.00,
			Date:         "2026-02-10",
			Method:       "Mobile Money",
			Verification: "Telecel Cash Ref: 88720194",
		},
		{
			ID:           "PAY-202604",
			ReceiptNo:    "REC-0004",
			BillID:       "BL-202604",
			MemberID:     "MEM-202604",
			Amount:       2500.00,
			Date:         "2026-01-22",
			Method:       "Cheque",
			Verification: "Stanbic Cheque #004491",
		},
		{
			ID:           "PAY-202605",
			ReceiptNo:    "REC-0005",
			BillID:       "BL-202606",
			MemberID:     "MEM-202606",
			Amount:       1200.00,
			Date:         "2026-02-14",
			Method:       "Mobile Money",
			Verification: "MTN MoMo Ref: 991823712",
		},
		{
			ID:           "PAY-202606",
			ReceiptNo:    "REC-0006",
			BillID:       "BL-202608",
			MemberID:     "MEM-202608",
			Amount:       400.00,
			Date:         "2026-03-02",
			Method:       "Cash",
			Verification: "Zonal Secretariat Receipt #0811",
		},
	}
	db.Create(&initialPayments)

	// 7. Activity
	initialActivity := []activity.Activity{
		{
			ID:          "ACT-001",
			Label:       "System Initialized",
			Description: "GNAG Zone 5 Association Database configured and seeded",
			Date:        "2026-01-01",
		},
		{
			ID:          "ACT-002",
			Label:       "Member Registered",
			Description: "Master Yaw Darko · GNAG-Z5-2026-0001",
			Date:        "2026-01-15",
		},
		{
			ID:          "ACT-003",
			Label:       "Payment Entry Recorded",
			Description: "REC-0001 · 1,200.00 GHS (MTN MoMo)",
			Date:        "2026-01-18",
		},
		{
			ID:          "ACT-004",
			Label:       "Plot Allocated",
			Description: "PL-A01 assigned to Master Yaw Darko",
			Date:        "2026-02-01",
		},
		{
			ID:          "ACT-005",
			Label:       "Payment Entry Recorded",
			Description: "REC-0002 · 600.00 GHS (GCB Bank Transfer)",
			Date:        "2026-02-04",
		},
		{
			ID:          "ACT-006",
			Label:       "Application Approved",
			Description: "Richard Koomson · Approved and assigned Member No. GNAG-Z5-2026-0008",
			Date:        "2026-02-20",
		},
		{
			ID:          "ACT-007",
			Label:       "Application Submitted",
			Description: "Kwadwo Asare · Diesel Fuel Injection Specialist",
			Date:        "2026-03-01",
		},
		{
			ID:          "ACT-008",
			Label:       "Payment Entry Recorded",
			Description: "REC-0006 · 400.00 GHS (Samuel Mensah)",
			Date:        "2026-03-02",
		},
	}
	db.Create(&initialActivity)

	log.Println("Database seed completed successfully with 10 members, 6 workshops, 8 plots, 8 bills, 6 payments, and 4 applications.")
	return nil
}
