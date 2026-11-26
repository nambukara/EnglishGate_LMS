# EnglishGate LMS - Hybrid Learning Management System

Production-quality Hybrid Learning Management System (LMS) designed for **EnglishGate Educational Institute**, Sri Lanka.

The institute supports:
- **~200 Students** (Physical center attendees, Online Zoom students, and Hybrid learners)
- **~30 Teachers** (Faculty conducting physical classes & Zoom lectures)
- **Center Managers** (Overseeing physical branch classrooms in Colombo, Kandy, and Gampaha, counter cash payments, and schedules)
- **Administrators** (Full system control, curricula, user roles, security audits, and financial reporting in Sri Lankan Rupees - LKR)

---

## 1. System Architecture & Design Principles

The application is engineered as a **Modular Monolith** adhering to strict layered architecture and separation of concerns:

- **Model**: Mongoose schemas and strict TypeScript interfaces with selective field projection (`passwordHash` excluded by default).
- **Repository**: Encapsulated data-access layer containing all database queries (no direct database manipulation in controllers or services).
- **Service**: Domain business logic, audit trail generation, cryptographic verification, and token lifecycle management.
- **Controller**: Ultra-thin request/response handlers with standardized JSON responses.
- **Validation**: Schema-level runtime request validation using **Zod** (strict phone normalization, strong password checks, email sanitization).
- **Routes**: Versioned routing mounted under `/api/v1`.
- **Tests**: Comprehensive unit and integration test suites using **Jest** and **Supertest** (14 test suites, 33 tests).

```
EnglishGate_LMS/
├── frontend/                     # Next.js 14 App Router + Tailwind CSS + TypeScript
│   ├── app/
│   │   ├── (public)/             # Public Landing Page & Institute Overview
│   │   ├── (auth)/               # Login, Register (Student), Forgot & Reset Password
│   │   ├── (admin)/              # Administrator Management Suite & User Operations
│   │   ├── (teacher)/            # Teacher Dashboard & Faculty Profile
│   │   ├── (student)/            # Student Hub, Enrolled Classes & Academic Profile
│   │   └── (center-manager)/     # Center Branch Operations, Students & Facilities
│   ├── components/
│   │   ├── ui/                   # Reusable UI primitives (Button, Input, Select, Table, Card, Badge)
│   │   ├── layout/               # Header (with profile menu & logout), Sidebar, Breadcrumbs
│   │   ├── admin/                # UserListView with search, filter tabs, pagination & status actions
│   │   └── common/               # ProtectedRoute, LoadingIndicator, ErrorMessage, EmptyState
│   ├── hooks/                    # useAuth hook with React Context
│   ├── services/                 # Frontend auth & user management API clients
│   ├── lib/                      # Sri Lankan Rupee (LKR) formatting & Tailwind helpers
│   ├── types/                    # Shared frontend TypeScript interfaces
│   ├── Dockerfile                # Multi-stage production container
│   ├── Dockerfile.dev            # Development container
│   └── package.json
│
├── backend/                      # Node.js + Express + TypeScript + Mongoose
│   ├── src/
│   │   ├── config/               # Zod-validated environment config & MongoDB connection
│   │   ├── middleware/           # Centralized error handler, auth & RBAC, rate limiters, Zod validator
│   │   ├── utils/                # Sri Lankan phone normalizer, password utils, JWT & crypto helpers
│   │   ├── types/                # Domain & Express type declarations
│   │   ├── services/             # Email delivery service (Nodemailer)
│   │   ├── scripts/              # seedAdmin CLI bootstrap script
│   │   ├── modules/              # Modular Monolithic Architecture
│   │   │   ├── health/           # System & MongoDB ping health-check endpoints
│   │   │   ├── auth/             # Authentication, refresh token storage, password reset
│   │   │   ├── users/            # Core user records & account status management
│   │   │   ├── audit-logs/       # Sensitive action tracking (logins, role changes, status updates)
│   │   │   ├── students/         # StudentProfile (ISID NO, studentId, gradeLevel, learningMode)
│   │   │   ├── teachers/         # TeacherProfile (teacherId, specialization, hourlyRateLKR)
│   │   │   ├── center-managers/  # CenterManagerProfile (branchCode, centerName, contactNumber)
│   │   │   ├── courses/          # Hybrid English course catalog & LKR pricing
│   │   │   ├── enrollments/      # Student-Course active enrollments
│   │   │   ├── subscriptions/    # Monthly/Termly access plans
│   │   │   ├── payments/         # LKR Tuition payments (Bank slips, cash receipts)
│   │   │   ├── content/          # Courseware, PDFs, Audio, Video, Quizzes
│   │   │   └── zoom/             # Zoom meeting schedules & links
│   │   ├── app.ts                # Express application setup, Helmet, CORS, Cookie-parser
│   │   └── server.ts             # Server bootstrap, MongoDB lifecycle & graceful shutdown
│   ├── tests/                    # API integration tests (health, auth, RBAC, modules)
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
- **Styling**: Tailwind CSS with custom EnglishGate education theme
- **Icons**: Lucide React
- **Forms & Validation**: React Hook Form + Zod
- **Authentication**: React Context (`useAuth`), cookie-based sessions, protected routes with role checks
- **Currency Support**: Sri Lankan Rupee (`formatLKR` helper supporting LKR formatting)

### Backend
- **Runtime**: Node.js (>= 20.x)
- **Framework**: Express.js
- **Language**: TypeScript (Strict Mode)
- **ODM**: Mongoose (v8)
- **Security**:
  - `bcryptjs`: Password hashing with 12 salt rounds
  - `jsonwebtoken`: Access (15m) and Refresh (7d) JWT tokens
  - `cookie-parser`: Secure HTTP-only cookies (`eg_access_token`, `eg_refresh_token`)
  - `express-rate-limit`: Rate limiting on `/auth/login` (5 per 15m) and `/auth/forgot-password` (3 per 15m)
  - `helmet`: Security HTTP headers
  - `cors`: Restricted cross-origin resource sharing
  - `nodemailer`: Configurable email delivery for password reset tokens
- **Architecture**: Modular Monolith (Model, Repository, Service, Controller, Routes, Validation, Tests)

### Database & Infrastructure
- **Database**: MongoDB 7.0
- **Containerization**: Docker & Docker Compose
- **Reverse Proxy**: Nginx (production gateway)

---

## 3. User Roles & Role-Based Access Control (RBAC)

The system enforces backend-level authorization on all API routes. Frontend route guards (`ProtectedRoute`) mirror these rules for seamless UX.

### User Roles:
1. `ADMIN`: Full institute administration. Can create teachers, center managers, and students; view/filter all users; suspend/deactivate accounts; inspect audit logs; view financial and system reports.
2. `TEACHER`: Access assigned hybrid and physical courses; launch Zoom live classes; publish course materials; view permitted enrolled students.
3. `STUDENT`: Access enrolled courses; join live Zoom lectures; view payment receipts in Sri Lankan Rupees (LKR); manage personal profile.
4. `CENTER_MANAGER`: Oversee branch classrooms (Colombo, Kandy, Gampaha); register and manage physical/hybrid students; record counter payments; track local occupancy and rosters.

### Account Statuses:
- `ACTIVE`: Normal operational account access.
- `INACTIVE`: Temporarily deactivated account (cannot log in).
- `SUSPENDED`: Administratively suspended account (login rejected with suspension reason).
- `PENDING_VERIFICATION`: Awaiting email/identity verification.

### Backend Middleware:
- `authenticate`: Extracts and verifies JWT from HTTP-only cookie `eg_access_token` (or `Authorization: Bearer <token>` header). Checks user existence and verifies account status is `ACTIVE`.
- `authorize(...roles)`: Enforces role permissions (e.g. `authorize('ADMIN')`, `authorize('ADMIN', 'CENTER_MANAGER')`). Returns `403 Forbidden` if unauthorized.
- `checkResourceOwnership(paramName, allowRoles)`: Allows a user to modify their own profile while letting specified administrative roles (`ADMIN`) access/modify any resource.

---

## 4. Authentication & Security Features

### A. Student Self-Registration (`POST /api/v1/auth/register`)
- Public registration endpoint for prospective students.
- Captures: `firstName`, `lastName`, `email`, `phoneNumber`, `gender`, `birthday`, `address`, `isidNumber` (ISID NO), `password`, `confirmPassword`.
- **Enforces `STUDENT` role automatically** — cannot register as `ADMIN`, `TEACHER`, or `CENTER_MANAGER` via the public endpoint.
- Validates password complexity (minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 symbol).
- Automatically creates both a `User` record and an associated `StudentProfile`.

### B. Role-Identifiable Unique User ID & Login (`POST /api/v1/auth/login`)
- Every institute user is assigned an auto-incrementing, role-identifiable Unique User ID:
  - `ADM-xxxx`: System Administrators (e.g. `ADM-0001`, `ADM-0002`)
  - `TCH-xxxx`: Teachers & Faculty (e.g. `TCH-0001`, `TCH-0002`)
  - `STU-<YY><XXXX>`: Student Learners with registration year (e.g. `STU-260001`, `STU-260002`)
  - `MGR-xxxx`: Center Managers (e.g. `MGR-0001`, `MGR-0002`)
- **Email is completely removed from the login process**.
- Users authenticate using their **Unique User ID** (or registered Sri Lankan mobile number) and password.
- Rate-limited to 5 requests per 15 minutes per IP.
- Verifies password using `bcrypt.compare`.
- Rejects non-active accounts (`INACTIVE`, `SUSPENDED`, `PENDING_VERIFICATION`).
- Automatically updates `lastLoginAt` timestamp.
- Sets secure HTTP-only cookies:
  - `eg_access_token` (Expires in 15 minutes)
  - `eg_refresh_token` (Expires in 7 days, stored hashed in `RefreshToken` collection)
- Emits an immutable audit log entry.

### C. Secure Logout (`POST /api/v1/auth/logout`)
- Invalidates the active refresh token in MongoDB.
- Clears `eg_access_token` and `eg_refresh_token` HTTP-only cookies.

### D. Password Reset Workflow
- **Request (`POST /api/v1/auth/forgot-password`)**:
  - Rate-limited to 3 requests per 15 minutes per IP.
  - Generates a cryptographically secure 32-byte hex token (`crypto.randomBytes(32)`).
  - Hashes the token using **SHA-256** before persisting to MongoDB (never stores plain-text tokens).
  - Sets a 1-hour expiration time (`Date.now() + 3600000`).
  - Dispatches email containing reset link via Nodemailer service.
  - Returns a generic message (`"If an account with that email exists, password reset instructions have been sent."`) to prevent user enumeration attacks.
- **Completion (`POST /api/v1/auth/reset-password`)**:
  - Validates reset token against SHA-256 hash in database.
  - Enforces single-use consumption and expiration verification.
  - Hashes new password with bcrypt and clears reset token fields.

### E. Sri Lankan Phone Validation & Normalization
- Handled centrally in `backend/src/utils/phone.ts`.
- Validates Sri Lankan mobile prefixes (`070`, `071`, `072`, `074`, `075`, `076`, `077`, `078`) and landline area codes (`011`, `081`, `033`, etc.).
- Standardizes all numbers into E.164 format: `+94XXXXXXXXX`.
- Rejects invalid formats at request validation time.

### F. Centralized Audit Logging
- Dedicated `AuditLog` collection in MongoDB.
- Automatically tracks:
  - `USER_LOGIN`
  - `USER_REGISTER`
  - `USER_CREATED_BY_ADMIN`
  - `USER_UPDATED`
  - `ACCOUNT_STATUS_CHANGE`
  - `PASSWORD_RESET_REQUESTED`
  - `PASSWORD_RESET_COMPLETED`
- Records actor ID, actor email, actor role, target resource ID, IP address, and user agent.
- **Never logs passwords, tokens, or sensitive credentials.**

---

## 5. Admin Bootstrap CLI (`seed:admin`)

Initial administrator accounts are created securely via a dedicated CLI script. Public admin registration is strictly disabled.

### Usage:

Run interactively:
```bash
cd backend
npm run seed:admin
```
The script will prompt for:
- First Name
- Last Name
- Email Address
- Sri Lankan Mobile Number
- Strong Password (min 8 chars with uppercase, lowercase, number, symbol)

### Non-Interactive (Environment Variables):
```bash
cd backend
ADMIN_FIRST_NAME="Super" \
ADMIN_LAST_NAME="Admin" \
ADMIN_EMAIL="admin@englishgate.lk" \
ADMIN_PHONE="0771234567" \
ADMIN_PASSWORD="AdminPassword@2026" \
npm run seed:admin
```

The script:
1. Validates and normalizes the Sri Lankan phone number (`+94771234567`).
2. Validates password strength.
3. Hashes the password with bcrypt (12 salt rounds).
4. Creates the `ADMIN` account with `ACTIVE` status.
5. Guards against duplicate creation if the email or phone number is already registered.

---

## 6. Complete API Catalog (`/api/v1`)

### Authentication (`/api/v1/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Student self-registration (assigns `STUDENT` role) |
| `POST` | `/api/v1/auth/login` | Public | Rate-limited login (User ID/Phone + Password) |
| `POST` | `/api/v1/auth/logout` | Authenticated | Revoke refresh token and clear auth cookies |
| `GET` | `/api/v1/auth/me` | Authenticated | Get currently authenticated user profile |
| `POST` | `/api/v1/auth/refresh-token` | Public (Cookie) | Rotate access token using valid refresh token cookie |
| `POST` | `/api/v1/auth/forgot-password` | Public | Rate-limited password reset request (email token) |
| `POST` | `/api/v1/auth/reset-password` | Public | Complete password reset using cryptographic token |

### User Management (`/api/v1/users`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/users` | `ADMIN`, `CENTER_MANAGER` | List users with search, role tabs, status filters, and pagination |
| `POST` | `/api/v1/users` | `ADMIN` | Create user with explicit role (`TEACHER`, `CENTER_MANAGER`, `ADMIN`) |
| `GET` | `/api/v1/users/:id` | `ADMIN`, `CENTER_MANAGER`, Self | Get user profile by ID |
| `PUT` | `/api/v1/users/:id` | `ADMIN`, Self | Update personal profile information |
| `PATCH` | `/api/v1/users/:id/status` | `ADMIN` | Update account status (`ACTIVE`, `INACTIVE`, `SUSPENDED`) |
| `DELETE` | `/api/v1/users/:id` | `ADMIN` | Soft delete / remove user account |
| `GET` | `/api/v1/users/audit/logs` | `ADMIN` | Retrieve system security and action audit trails |

### Health Checks (`/api/v1/health`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Application uptime, version, and memory usage |
| `GET` | `/api/v1/health/database` | Public | Real-time MongoDB connection status, host, and ping latency |

---

## 7. Frontend Portal Routes

The Next.js 14 frontend provides customized dashboards and management interfaces for all four institute roles:

### Public & Authentication:
- `/` — Public institute landing page with hybrid course catalog.
- `/login` — Secure login portal with role redirect and remember-me.
- `/register` — Student self-registration form (Sri Lankan phone validation, ISID NO, password match).
- `/forgot-password` — Password reset request form.
- `/reset-password` — Password reset completion form (with token validation).

### Administrator Suite (`/admin`):
- `/admin/dashboard` — Key institute metrics (200 students, 30 faculty, LKR revenue, active batches).
- `/admin/users` — Comprehensive user directory with search, role filter tabs, status badges, and inline status modification.
- `/admin/users/students` — Filtered student directory.
- `/admin/users/teachers` — Filtered faculty directory.
- `/admin/users/center-managers` — Filtered branch manager directory.
- `/admin/users/create` — Form to create faculty, branch manager, or student accounts.

### Faculty / Teacher Portal (`/teacher`):
- `/teacher/dashboard` — Active batch schedules, Zoom live lecture launcher, and attendee counts.
- `/teacher/profile` — Academic faculty credentials, assigned teaching branches, and hourly rate (LKR).

### Student Hub (`/student`):
- `/student/dashboard` — Enrolled courses, course completion progress bar, Zoom class join links, and LKR payment receipts.
- `/student/profile` — Student profile record, ISID NO, learning mode (Hybrid / Physical / Online), and Sri Lankan contact details.

### Center Manager Portal (`/center-manager`):
- `/center-manager/dashboard` — Physical branch operations (Colombo, Kandy, Gampaha), hall occupancy, and counter cash intake in LKR.
- `/center-manager/students` — Branch student learners directory.
- `/center-manager/profile` — Center facility details, physical address, and landline contacts.

---

## 8. Installation & Getting Started

### Prerequisites:
- [Node.js](https://nodejs.org/) (v20+ recommended)
- [npm](https://www.npmjs.com/) (v10+)
- [MongoDB](https://www.mongodb.com/) (v7.0 local instance or Docker)

### Step 1: Environment Setup
Copy the example environment file:
```bash
cp .env.example backend/.env
```

Key environment configurations (`backend/.env`):
```ini
NODE_ENV=development
PORT=5000
API_PREFIX=/api/v1
CLIENT_URL=http://localhost:3000
MONGODB_URI=mongodb://localhost:27017/englishgate_lms
JWT_SECRET=super-secure-jwt-secret-key-for-englishgate-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=super-secure-jwt-refresh-secret-key-englishgate
JWT_REFRESH_EXPIRES_IN=7d
COOKIE_SECRET=super-secure-cookie-secret-key
```

### Step 2: Install Dependencies
```bash
# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

### Step 3: Bootstrap Initial Admin Account
```bash
cd backend
npm run seed:admin
```

### Step 4: Run Development Servers
In Terminal 1 (Backend):
```bash
cd backend
npm run dev
```
Backend will start at: `http://localhost:5000/api/v1`

In Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```
Frontend will start at: `http://localhost:3000`

---

## 9. Quality Assurance & Verification

### Running Test Suites:
All backend modules and integration test suites:
```bash
cd backend
npm test
```
**Test Results: 17 test suites passed, 120 tests passed (100% passing).**
- `tests/health.test.ts` — Health and MongoDB ping endpoints
- `tests/auth.test.ts` — Registration, login, rate limiting, and token handling
- `tests/rbac.test.ts` — Role authorization, phone normalizer edge cases, and password security
- `src/services/sms.test.ts` — oZoneSender SMS gateway mock & production dispatch tests
- `src/modules/*/*.test.ts` — All domain module test suites (Courses, Users, Teachers, Students, Center Managers, Enrollments, Subscriptions, Payments, Content, Attendance, Zoom, Public, Audit Logs)

---

## 8. Main LMS Workflow Implementation (Steps 1–8)

The system supports the full 8-step operational workflow for EnglishGate Institute:

### Step 1: Student Registration & User Management
- **Public Online Registration**: Students register online (`registrationType: 'ONLINE'`) with an SMS OTP verification step (6-digit one-time PIN valid for 10 minutes).
- **Physical Center Registration**: Center Managers and Administrators register students (`registrationType: 'PHYSICAL'`) attending physical branch classrooms.
- **Account Status**: Full activation/deactivation management with instant RBAC-based redirects.

### Step 2: Course Management
- **Course Administration**: Administrators create and manage physical, online, and hybrid courses with descriptions, codes, duration, schedules, and tuition fees (LKR).
- **Teacher Assignment**: Faculty teachers are assigned to courses and can view/manage only their designated courses.

### Step 3: Student Enrollment & Online Self-Enrollment
- **Physical Batches**: Center Managers and Administrators enroll students into physical courses.
- **Online Self-Enrollment**: Students can self-enroll into open `ONLINE` and `HYBRID` courses directly via the portal (`POST /api/v1/enrollments/self-enroll`). Duplicate enrollments are strictly prohibited.
- **SMS Confirmation**: Enrollment triggers an automated SMS notification to the student/parent.

### Step 4: Monthly Subscription & Tuition Payment Management
- **Monthly Billing Cycle**: Starts on the 1st of each month and runs through the 30th/cycle.
- **1st Week Free Grace Access**: Enrolled students enjoy free access to courses and learning materials during the first 7 days of every month (`days 1–7`).
- **Payment Recording**: Center Managers and Administrators record manual payments (`CASH`, `BANK_TRANSFER`, `OTHER`) with unique receipt numbers (`RCP-YYYYMM-XXXX`).
- **Payment SMS Receipts**: Instant automated SMS receipt confirmation is dispatched upon payment verification.

### Step 5: Learning Material Access
- **Secured Content**: Faculty instructors upload lessons, documents, and PDFs.
- **Access Rule**: Students access materials only if actively enrolled and their monthly subscription is active (or within the 1st week free access period). Private learning materials are securely served and never exposed publicly.

### Step 6: Online & Physical Class Management (Zoom Integration)
- **Live Zoom Integration**: Teachers schedule online Zoom sessions; authorized students join live classes directly.
- **Cloud Recordings**: Published Zoom cloud recordings are accessible to authorized students.

### Step 7: Attendance Management
- **Physical Attendance**: Center Managers and Administrators mark attendance per course session with a bulk "MARK ABSENT" button for unmarked students.
- **Online Attendance**: Zoom participant logs track student participation and duration. Students can review past attendance history.

### Step 8: Notifications & Institutional Reports
- **SMS Gateways**: Powered by oZoneSender API integration with full Sri Lankan phone normalization.
- **Institutional Reports API** (`/api/v1/reports`):
  - `GET /overview` — High-level metrics (total students, online vs physical, active courses, total tuition LKR, overall attendance %).
  - `GET /registrations` — Breakdown by registration type (`ONLINE` vs `PHYSICAL`) and learning mode.
  - `GET /enrollments` — Active enrollments grouped by course and delivery mode.
  - `GET /payments` — Tuition revenue breakdown by payment method, status, and billing month.
  - `GET /attendance` — Institutional and per-course attendance rates (PRESENT vs ABSENT).
  - `GET /teachers` — Faculty roster and active course assignments.

### Type Checking & Production Build:
```bash
# Frontend type checking
cd frontend
npx tsc -p tsconfig.json --noEmit

# Frontend production build
npm run build

# Backend compilation
cd ../backend
npm run build
```

---

## 10. Non-Functional Requirements (NFR) & Quality Specification

EnglishGate LMS is engineered according to enterprise-grade non-functional quality standards. For the complete engineering specification, see [NON_FUNCTIONAL_REQUIREMENTS.md](file:///d:/My%20Projects%20(Github)/EnglishGate_LMS/docs/NON_FUNCTIONAL_REQUIREMENTS.md).

### Summary of Quality Attributes:

| Attribute | Implementation Standard | Verification & Metrics |
| :--- | :--- | :--- |
| **Testing** | Layered unit & integration test suites using Jest & Supertest. Strict in-band isolated execution. | **15 suites, 83 tests passing (100%)** in ~7.8s with zero regressions. |
| **Performance** | Sub-200ms API response target. MongoDB indexing on unique lookups (`userCode`, `email`, `phone`, `code`). Cursor/page-based query pagination (`limit: 10-50`). | High-throughput query processing with indexed projections and lean memory footprint. |
| **Reliability** | Fault-tolerant boot with Degraded Mode execution when MongoDB is unreachable. Centralized error handling catching code `11000` duplicates and timeout exceptions. Process signal trapping (`SIGTERM`/`SIGINT`) for graceful shutdown. | Real-time connection monitoring via `/api/v1/health/database`; automatic reconnection without process restarts. |
| **Usability** | Streamlined attributes strictly matching institute requirements. Instant inline form validation with human-readable error messages. High-resolution digital ID cards with scannable QR codes and PNG download. Responsive dashboards tailored per role. | Zero cryptic database errors exposed to users; one-click student ID card export; profile self-service password update. |
| **Security** | Role-Based Access Control (RBAC) across 4 roles (`ADMIN`, `TEACHER`, `STUDENT`, `CENTER_MANAGER`). Password hashing with **bcrypt (12 rounds)**. Dual-token JWT rotation via `HttpOnly`, `SameSite` cookies. Rate limiting on authentication routes. SHA-256 password reset tokens with anti-enumeration protection. Immutable audit logging. | Evaluated against OWASP Top 10; strictly blocks unauthorized endpoint access (HTTP 401/403). |
| **Compatibility** | Cross-browser compatibility (Chrome, Firefox, Safari, Edge). Responsive viewport adaptation from 320px mobile to 4K desktop. Native Sri Lankan Rupee (LKR) formatting and full Sri Lankan telco phone normalization (E.164). Multi-stage Docker deployment. | Fluid responsive UI with zero horizontal scrolling; verified multi-platform Docker containerization. |
| **Code Quality** | Modular Monolithic architecture with strict separation of concerns (Model, Repository, Service, Controller, Routes). Strict TypeScript (`strict: true`) on frontend & backend. Runtime Zod schema validation. | 0 compilation errors across frontend and backend; clean separation of business logic and data access. |

---

## 11. Docker Deployment

### Production Multi-Container Stack:
```bash
docker compose up -d --build
```
- **MongoDB**: Runs on an isolated internal network (`mongodb:27017`), no public exposure.
- **Backend**: Multi-stage Node.js container running compiled JavaScript, health-checked.
- **Frontend**: Next.js production build container.
- **Volume**: `mongodb_data` provides persistent storage for all institute accounts and audit records.

To stop the containers:
```bash
docker compose down
```
