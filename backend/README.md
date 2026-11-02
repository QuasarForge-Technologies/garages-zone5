# GNAG Zone 5 Backend API (Go + Gin)

Clean architecture RESTful backend API for Ghana National Association of Garages (GNAG) Zone 5 built with Go, Gin, and GORM.

---

## 📁 Project Structure

```text
backend/
├── cmd/
│   └── api/
│       └── main.go                  # Application entry point & server bootstrap
├── internal/
│   ├── config/
│   │   └── config.go                # Environment & configuration loader
│   ├── database/
│   │   └── database.go              # Database connection, auto-migrations, and seeds
│   ├── middleware/
│   │   ├── auth.go                  # JWT authentication & RBAC middleware
│   │   ├── cors.go                  # CORS header handling
│   │   ├── logger.go                # Structured HTTP request logger
│   │   └── recovery.go              # Safe panic recovery
│   ├── modules/                     # Domain feature modules (Clean Architecture)
│   │   ├── auth/                    # Authentication (login, register, me)
│   │   ├── users/                   # User accounts & RBAC management
│   │   ├── members/                 # Member records & next-of-kin
│   │   ├── workshops/               # Workshop directory & capacity
│   │   ├── applications/            # Membership applications & approvals
│   │   ├── plots/                   # Land & plot inventory/allocations
│   │   ├── finance/                 # Association bills & payment receipts
│   │   └── activity/                # Audit & activity logging
│   └── platform/                    # Shared infrastructure
│       ├── errors/                  # Standard application errors
│       ├── response/                # Unified JSON response helpers
│       └── utils/                   # Password hashing (bcrypt) & JWT helpers
├── migrations/
│   ├── 000001_init_schema.up.sql    # SQL migration UP
│   └── 000001_init_schema.down.sql  # SQL migration DOWN
├── tests/
│   ├── test_helpers.go              # In-memory test suite router & DB setup
│   └── integration_test.go          # API integration tests
├── .env                             # Local environment secrets (ignored by Git)
├── .env.example                     # Environment template
├── .gitignore
├── go.mod
├── go.sum
└── README.md
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Go 1.22+ (tested with Go 1.26)
- GCC (optional, pure Go SQLite driver is included)

### 2. Configure Environment
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Run the Server
From the `backend/` directory:
```bash
go run cmd/api/main.go
```
The server starts by default at `http://localhost:8080`.
On first start, it automatically connects to SQLite, creates tables, and seeds default records!

---

## 🔑 Default Seed Accounts

| Role | Email | Password |
|---|---|---|
| **Administrator** | `admin@gnagzone5.org` | `admin123` |
| **Executive** | `executive@gnagzone5.org` | `exec123` |

---

## 📡 API Endpoints Overview

All API endpoints are prefixed with `/api/v1`:

### Authentication & Profile (`/api/v1/auth`)
- `POST /api/v1/auth/login` — Authenticate and receive JWT
- `POST /api/v1/auth/register` — Register a new account
- `GET  /api/v1/auth/me` — Get authenticated user profile *(Requires Bearer Token)*
- `POST /api/v1/auth/logout` — Logout user session

### Users (`/api/v1/users`) *(Protected)*
- `GET    /api/v1/users` — List all users
- `GET    /api/v1/users/:id` — Get user by ID
- `POST   /api/v1/users` — Create user
- `PUT    /api/v1/users/:id` — Update user
- `DELETE /api/v1/users/:id` — Delete user

### Members (`/api/v1/members`)
- `GET    /api/v1/members` — List all members
- `GET    /api/v1/members/:id` — Get single member details
- `POST   /api/v1/members` — Register new member
- `PUT    /api/v1/members/:id` — Update member record
- `DELETE /api/v1/members/:id` — Delete member record

### Workshops (`/api/v1/workshops`)
- `GET    /api/v1/workshops` — List workshops
- `GET    /api/v1/workshops/:id` — Get workshop
- `POST   /api/v1/workshops` — Add workshop
- `PUT    /api/v1/workshops/:id` — Update workshop
- `DELETE /api/v1/workshops/:id` — Remove workshop

### Applications (`/api/v1/applications`)
- `GET    /api/v1/applications` — List applications
- `POST   /api/v1/applications` — Submit membership application
- `PUT    /api/v1/applications/:id/review` — Approve/Reject application
- `DELETE /api/v1/applications/:id` — Remove application

### Land & Plots (`/api/v1/plots`)
- `GET    /api/v1/plots` — List all plots
- `POST   /api/v1/plots` — Add plot to inventory
- `POST   /api/v1/plots/:id/allocate` — Allocate plot to member
- `POST   /api/v1/plots/:id/mark-owned` — Update status to owned
- `DELETE /api/v1/plots/:id` — Remove available plot

### Finance (`/api/v1/finance`)
- `GET    /api/v1/finance/bills` — List bills
- `POST   /api/v1/finance/bills` — Issue new bill
- `DELETE /api/v1/finance/bills/:id` — Delete unpaid bill
- `GET    /api/v1/finance/payments` — Payment history
- `POST   /api/v1/finance/payments` — Record payment & generate receipt
- `GET    /api/v1/finance/summary` — Financial statistics & balance

### Activity Log (`/api/v1/activity`)
- `GET    /api/v1/activity` — Retrieve recent activity stream
- `POST   /api/v1/activity` — Log custom activity

---

## 🧪 Running Tests

Run the integration test suite:
```bash
go test -v ./tests/...
```
