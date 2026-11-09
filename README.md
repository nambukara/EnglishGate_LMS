# EnglishGate LMS - Hybrid Learning Management System

Production-quality Hybrid Learning Management System (LMS) designed for **EnglishGate Educational Institute**, Sri Lanka.

The institute supports:
- **~200 Students** (Physical center attendees, Online Zoom students, and Hybrid learners)
- **~30 Teachers** (Faculty conducting physical classes & Zoom lectures)
- **Center Managers** (Overseeing physical branch classrooms, counter cash payments, and schedules)
- **Administrators** (Full system control, curricula, user roles, and financial reporting in Sri Lankan Rupees - LKR)

---

## 1. Architecture & Design Principles

The application is structured as a **Modular Monolith** adhering to strict layered architecture and separation of concerns:

- **Model**: Mongoose schemas and strict TypeScript interfaces.
- **Repository**: Encapsulated data-access layer (no raw queries in services or controllers).
- **Service**: Pure business logic, reusable and independent of HTTP layer.
- **Controller**: Ultra-thin request/response handling and status formatting.
- **Validation**: Schema-level runtime request validation using **Zod**.
- **Routes**: Clear, versioned routing mounted under `/api/v1`.
- **Tests**: Unit and integration test suites using **Jest** and **Supertest**.

```
EnglishGate_LMS/
├── frontend/                     # Next.js 14 App Router + Tailwind CSS + TypeScript
│   ├── app/
│   │   ├── (public)/             # Public Landing Page & Course Catalog
│   │   ├── (auth)/               # Login & Registration Portals
│   │   ├── (admin)/              # Administrator Management Dashboard
│   │   ├── (teacher)/            # Teacher & Faculty Dashboard
│   │   ├── (student)/            # Student Learning Portal
│   │   └── (center-manager)/     # Center Branch Operations Dashboard
│   ├── components/
│   │   ├── ui/                   # Reusable UI primitives (Button, Input, Select, Table, Card, Badge)
│   │   ├── layout/               # Header, Sidebar, Breadcrumbs, DashboardLayout
│   │   └── common/               # Loading indicators, Error alerts, Empty states
│   ├── lib/                      # Currency (LKR), Utilities (cn)
│   ├── services/                 # API service client
│   ├── types/                    # Shared frontend TypeScript types
│   ├── Dockerfile                # Multi-stage production container
│   ├── Dockerfile.dev            # Development container with hot-reloading
│   └── package.json
│
├── backend/                      # Node.js + Express + TypeScript + Mongoose
│   ├── src/
│   │   ├── config/               # Environment (Zod-validated) & MongoDB configuration
│   │   ├── middleware/           # Centralized error handler, Zod validator, 404 handler
│   │   ├── utils/                # Standardized ApiResponse, ApiError, asyncHandler
│   │   ├── types/                # Domain & Express type declarations
│   │   ├── modules/              # Modular Domain Architecture
│   │   │   ├── health/           # System & MongoDB health-check endpoints
│   │   │   ├── auth/             # Authentication & Refresh token records
│   │   │   ├── users/            # Core user accounts & profile management
│   │   │   ├── students/         # Student profiles (200+ learners, learning modes)
│   │   │   ├── teachers/         # Faculty profiles (30+ instructors, specializations)
│   │   │   ├── center-managers/  # Branch manager records & branch codes
│   │   │   ├── courses/          # Hybrid English course catalog & LKR pricing
│   │   │   ├── enrollments/      # Student-Course active enrollments
│   │   │   ├── subscriptions/    # Monthly/Termly access plans
│   │   │   ├── payments/         # LKR Tuition payments (Bank slips, cash, online)
│   │   │   ├── content/          # Courseware, PDFs, Audio, Video, Quizzes
│   │   │   └── zoom/             # Zoom meeting schedules & links
│   │   ├── app.ts                # Express application setup, Helmet, CORS, Middlewares
│   │   └── server.ts             # Server bootstrap, MongoDB lifecycle & graceful shutdown
│   ├── tests/                    # API integration tests (health check, 404, etc.)
│   ├── Dockerfile                # Multi-stage production container
│   ├── Dockerfile.dev            # Development container
│   └── package.json
│
├── infrastructure/
│   ├── nginx/                    # Reverse-proxy configuration for production
│   └── docker/
├── docker-compose.yml            # Multi-container production stack
├── docker-compose.dev.yml        # Multi-container development stack
├── .env.example                  # Environment configuration reference
└── README.md
```

---

## 2. Technology Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (Strict Mode)
- **Styling**: Tailwind CSS with custom educational institute theme
- **Icons**: Lucide React
- **Forms & Validation**: React Hook Form + Zod
- **Currency Support**: Sri Lankan Rupee (`formatLKR`) helper

### Backend
- **Runtime**: Node.js (>= 20.x)
- **Framework**: Express.js
- **Language**: TypeScript (Strict Mode)
- **ODM**: Mongoose (v8)
- **Validation**: Zod schema validation
- **Security**: Helmet, CORS, non-root Docker execution
- **Architecture**: Modular Monolith (Model, Repository, Service, Controller, Routes, Validation, Tests)

### Database & Infrastructure
- **Database**: MongoDB 7.0
- **Containerization**: Docker & Docker Compose
- **Reverse Proxy**: Nginx (optional edge routing)

---

## 3. Getting Started & Installation

### Prerequisites
- [Node.js](https://nodejs.org/) (v20+ recommended)
- [npm](https://www.npmjs.com/) (v10+)
- [MongoDB](https://www.mongodb.com/) (local instance or Docker container)
- [Docker Desktop](https://www.docker.com/) (optional for containerized setup)

### Step 1: Clone the Repository
```bash
git clone https://github.com/your-org/EnglishGate_LMS.git
cd EnglishGate_LMS
```

### Step 2: Configure Environment Variables
Copy `.env.example` to both backend and root:
```bash
cp .env.example backend/.env
```

Key environment settings:
| Variable | Description | Default |
| :--- | :--- | :--- |
| `NODE_ENV` | Application environment (`development` / `production`) | `development` |
| `PORT` | Backend port | `5000` |
| `API_PREFIX` | API versioning prefix | `/api/v1` |
| `CLIENT_URL` | Frontend URL for CORS | `http://localhost:3000` |
| `MONGODB_URI` | MongoDB connection URI | `mongodb://localhost:27017/englishgate_lms` |
| `JWT_SECRET` | Secret key for JWT generation | (configured in `.env`) |

---

## 4. Running the Development Environment

### Running Backend (Node.js + Express)
```bash
cd backend
npm install
npm run dev
```
Backend will start at: `http://localhost:5000`  
Base API endpoint: `http://localhost:5000/api/v1`

### Running Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
Frontend will start at: `http://localhost:3000`

---

## 5. Dockerized Deployment

### Production Stack (Backend + Frontend + MongoDB)
Run all services with a single command:
```bash
docker compose up -d --build
```

In production mode:
- **MongoDB** is kept internal (`expose: 27017`), inaccessible from outside the internal network.
- **Backend** runs health checks and is reachable on port `5000`.
- **Frontend** runs production build and is exposed on port `3000`.
- Persistent data is stored in the Docker volume `mongodb_data`.

To stop the containers:
```bash
docker compose down
```

### Development Stack with Docker
```bash
docker compose -f docker-compose.dev.yml up --build
```

---

## 6. API Endpoints & Health Checks

All responses follow the unified JSON standard format:
```json
{
  "success": true,
  "message": "API is running",
  "data": {}
}
```

### Initial Health Endpoints:
- `GET /api/v1/health`: System health, uptime, version, and environment.
- `GET /api/v1/health/database`: Real-time MongoDB connection status, host, database name, and ping roundtrip time.

### Domain Module Endpoints (Foundation Level):
- `POST /api/v1/auth/login` & `/register`
- `GET /api/v1/users`
- `GET /api/v1/students`
- `GET /api/v1/teachers`
- `GET /api/v1/center-managers`
- `GET /api/v1/courses`
- `GET /api/v1/enrollments`
- `GET /api/v1/subscriptions`
- `GET /api/v1/payments`
- `GET /api/v1/content`
- `GET /api/v1/zoom`

---

## 7. Quality Assurance & Testing

### Backend Unit & Integration Tests:
```bash
cd backend
npm test
```

### Type Checking & Build:
```bash
# Backend build verification
cd backend
npm run build

# Frontend build verification
cd frontend
npm run build
```

---

## 8. Role Portals Preview

Navigate to `http://localhost:3000` to preview:
1. **Public Website**: Institute overview, programs, and LKR pricing.
2. **Authentication Pages**: Role switcher login and account registration.
3. **Admin Dashboard** (`/admin`): 200+ students, 30+ teachers, 3 branches, and revenue in LKR.
4. **Teacher Portal** (`/teacher`): Zoom session launcher, batch overview, and curriculum.
5. **Student Hub** (`/student`): Registered course modules, live Zoom access, and LKR receipts.
6. **Center Manager Ops** (`/center-manager`): Physical halls, branch attendance, and counter receipts.
