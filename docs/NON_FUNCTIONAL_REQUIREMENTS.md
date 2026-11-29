# EnglishGate LMS — Non-Functional Requirements (NFR) & Quality Specification

**Document Version:** 2.0  
**Status:** Approved & Implemented  
**Target Environment:** EnglishGate Educational Institute, Sri Lanka  
**Scope:** Hybrid Learning Management System (LMS) — Next.js 14 Frontend, Node.js/Express Backend, MongoDB Atlas / Local Engine

---

## 1. Executive Summary

This specification defines the non-functional requirements (NFRs), quality attributes, and architectural constraints governing the EnglishGate LMS. The system is designed to support 200+ active students, 30+ faculty teachers, branch center managers across Colombo, Kandy, and Gampaha, and executive administrators, delivering hybrid education (physical classrooms and Zoom virtual lectures).

The architectural design satisfies six primary quality pillars:
1. **Testing & Testability**
2. **Performance & Scalability**
3. **Reliability & Fault Tolerance**
4. **Usability & Human-Centered Design**
5. **Security & Information Assurance**
6. **Compatibility & Multi-Platform Portability**

```
+---------------------------------------------------------------------------------------+
|                                  EnglishGate LMS                                      |
+---------------------------------------------------------------------------------------+
|  TESTING          PERFORMANCE        RELIABILITY       USABILITY      SECURITY        |
|  - 15 Suites      - Sub-200ms API    - Degraded Boot   - Strict UX    - RBAC (4 Roles)|
|  - 83 Tests       - Mongo Indexing   - Auto-Recovery   - ID + QR      - Bcrypt (12)   |
|  - Unit & Int.    - Pagination       - Graceful Stop   - Form Val.    - JWT Rotation  |
|  - Supertest      - Asset Optim.     - Audit Logging   - Res. UI      - HttpOnly Cookie|
+---------------------------------------------------------------------------------------+
|                                    COMPATIBILITY                                      |
|  - Modern Browsers (Chrome, FF, Safari, Edge) | Responsive (320px - 4K) | Docker Multi-Arch|
+---------------------------------------------------------------------------------------+
```

---

## 2. Testing & Quality Assurance Requirements

### 2.1 Scope & Strategy
- **Layered Verification:** Testing is enforced across all architectural tiers:
  - Unit tests for domain models, repositories, and utility functions.
  - Integration tests for Express routes, controllers, middleware, and database operations.
  - End-to-end type validation using TypeScript compiler checks (`tsc --noEmit`).
- **Automation Framework:**
  - Test Runner: **Jest** (v29.7.0) with `ts-jest` preprocessor in strict in-band execution mode (`--runInBand --detectOpenHandles --forceExit`).
  - HTTP Assertions: **Supertest** (v6.3.4) against Express application instances.

### 2.2 Metrics & Current Status
| Metric | Requirement | Measured Result | Status |
| :--- | :--- | :--- | :--- |
| **Test Suites** | $\ge 15$ suites | **15 passed, 15 total (100%)** | Pass |
| **Test Cases** | $\ge 80$ unit & integration tests | **83 passed, 83 total (100%)** | Pass |
| **Execution Duration** | $\le 20$ seconds for full test suite | **~7.8 seconds** | Pass |
| **Zero Regressions** | 0 failing tests on `main` branch | **0 failures** | Pass |
| **Type Integrity** | 0 TypeScript errors on frontend & backend | **0 compilation errors** | Pass |

### 2.3 Covered Test Suites Breakdown
1. `tests/auth.test.ts` — Registration, authentication, token rotation, and password reset flows.
2. `tests/health.test.ts` — Liveness and database readiness probe responses.
3. `tests/rbac.test.ts` — Route authorization, phone normalizer edge cases, and password strength checks.
4. `src/modules/courses/courses.test.ts` — Course CRUD, fee formatting, and teacher assignment logic.
5. `src/modules/users/users.test.ts` — User lifecycle, role permissions, and duplicate detection.
6. `src/modules/teachers/teachers.test.ts` — Faculty directory, specializations, and assignments.
7. `src/modules/students/students.test.ts` — Student registration, ISID validation, and profile retrieval.
8. `src/modules/center-managers/center-managers.test.ts` — Branch center manager operations.
9. `src/modules/enrollments/enrollments.test.ts` — Course enrollment lifecycle and capacity checks.
10. `src/modules/payments/payments.test.ts` — LKR payment tracking, slips, and fee calculations.
11. `src/modules/subscriptions/subscriptions.test.ts` — Termly and monthly access subscriptions.
12. `src/modules/content/content.test.ts` — Learning materials, PDFs, and multimedia uploads.
13. `src/modules/zoom/zoom.test.ts` — Zoom meeting scheduling, links, and meeting status.
14. `src/modules/public/public.test.ts` — Public landing page, course discovery, and institute info.
15. `src/modules/audit-logs/` — Immutable security event audit logging.

---

## 3. Performance & Scalability Requirements

### 3.1 Latency & Throughput Targets
- **API Response Time:** 
  - Read queries (e.g., `GET /api/v1/courses`, `GET /api/v1/users`): $\le 150\text{ ms}$ (95th percentile).
  - Write queries (e.g., `POST /api/v1/courses`, `PUT /api/v1/users/:id`): $\le 250\text{ ms}$ (95th percentile).
  - Health checks (`GET /api/v1/health`): $\le 25\text{ ms}$.
- **Concurrent Users:** Designed to handle 100+ concurrent active sessions without degradation, matching institute peak enrollment and lecture start times.

### 3.2 Database Optimization & Indexing
- **Indexed Fields:**
  - `User.email` — Unique sparse index.
  - `User.phoneNumber` — Unique index (normalized E.164).
  - `User.userCode` — Unique index (`ADM-xxxx`, `TCH-xxxx`, `STU-YY-XXXX`, `MGR-xxxx`).
  - `Course.code` — Unique uppercase index (`ENG-xxxx`).
  - `StudentProfile.isidNumber` — Unique index.
  - `CourseAssignment` — Compound index on `{ courseId: 1, teacherId: 1, status: 1 }`.
- **Query Pagination:**
  - All collection listing endpoints (`/users`, `/courses`, `/enrollments`, `/audit/logs`) enforce cursor/page-based pagination (`page` and `limit`, capped at 50 records per page) to eliminate memory bloat and slow network transfers.
- **Selective Field Projection:**
  - Mongoose models configure `select: false` on sensitive or heavy fields (e.g., `passwordHash`, `resetPasswordToken`) preventing accidental payload overfetching.

### 3.3 Frontend Asset Delivery
- Next.js 14 App Router with Server-Side Rendering (SSR) for static landing pages and client-side hydrated views for authenticated dashboards.
- Dynamic route code-splitting and automated CSS tree-shaking with Tailwind CSS.
- Image optimization: course thumbnails and user profile images constrained to 2MB maximum file size with client-side preview.

---

## 4. Reliability & Availability Requirements

### 4.1 Availability Goal
- **Target Uptime:** 99.5% operational availability during academic hours (07:00 to 22:00 Sri Lanka Standard Time, IST/UTC+5:30).

### 4.2 Graceful Degradation & Resilient Startup
- **Degraded Mode Execution:** If MongoDB Atlas or the database cluster is unreachable at initial process startup, the backend does not crash. It logs an explicit warning, enters **Degraded Mode**, and binds the HTTP port to serve `/api/v1/health/database` diagnostic status to DevOps administrators.
- **Automatic Reconnection:** Mongoose maintains an automatic reconnection loop (`heartbeatFrequencyMS: 10000`) that seamlessly reconnects when connectivity is restored without requiring process restarts.
- **Detailed Database Diagnostics:**
  - Endpoint `GET /api/v1/health/database` provides real-time connection state (`connected`, `connecting`, `disconnected`, `degraded`), host names, and ping latency metrics.

### 4.3 Error Handling & Fault Isolation
- **Centralized Error Middleware:** 
  - Catches all operational errors via `ApiError`.
  - Translates MongoDB duplicate key errors (code `11000`), validation errors, and invalid ObjectIds into clean HTTP 400 responses with descriptive English messages.
  - Maps database timeout errors (`MongooseServerSelectionError`) to HTTP 503 Service Unavailable.
- **Crash Prevention:**
  - Global process-level listeners for `unhandledRejection` and `uncaughtException` log critical details to `stderr` and initiate clean, ordered shutdown procedures.
- **Graceful Shutdown:**
  - Standard Unix signals (`SIGTERM`, `SIGINT`) are intercepted. The server stops accepting new connections, drains pending HTTP requests, closes the MongoDB connection, and terminates cleanly within a 10-second timeout window.

---

## 5. Usability & User Experience (UX) Requirements

### 5.1 Strict Domain Attribute Alignment
To maximize data accuracy and eliminate UI clutter, all domain entities strictly capture only necessary institute attributes:
- **Student Profile:**
  - Auto-generated Unique ID (`STU-YY-XXXX`)
  - First Name & Last Name
  - Email Address (Unique)
  - Mobile Number (Unique Sri Lankan format)
  - Gender (`MALE`, `FEMALE`, `OTHER`)
  - ISID Number (Unique Institute Student Identifier)
  - Profile Picture (PNG format)
  - Password (Secure credential)
- **Teacher Profile:**
  - Auto-generated Unique ID (`TCH-XXXX`)
  - First Name & Last Name
  - Email Address (Unique)
  - Mobile Number (Unique)
  - Gender
  - Specializations (e.g., IELTS, General English, Spoken)
  - Academic Bio
  - Profile Picture (PNG format)
  - Password
- **Admin & Center Manager Profiles:**
  - Auto-generated Unique ID (`ADM-XXXX` / `MGR-XXXX`)
  - First Name & Last Name
  - Email Address (Unique)
  - Mobile Number (Unique)
  - Gender
  - Profile Picture (PNG format)
  - Password
- **Course Attributes:**
  - Course Title
  - Course Code (System generated uppercase: `ENG-XXXX`)
  - Course Description
  - Delivery Mode (`PHYSICAL`, `ONLINE`)
  - Tuition Fee (Sri Lankan Rupees - LKR)
  - Course Thumbnail / Cover Image (PNG format, optional)
  - Initial Status (`DRAFT`, `ACTIVE`, `INACTIVE`)
  - Assigned Faculty Teacher

### 5.2 Digital Identity Cards with Scannable QR Codes
- Every student and faculty member has a generated digital Institute ID Card directly within their profile view.
- **Scannable QR Code:** Embeds the user's role-identifiable Unique ID (`STU-...`, `TCH-...`), verifiable by center scanners or classroom proctors.
- **High-Resolution Export:** Admins and Center Managers can download official ID cards as PNG images with institute branding, student photograph, ISID number, and issue date for printing physical credentials.

### 5.3 Self-Service Password Management
- Every user (Student, Teacher, Center Manager, Admin) can change their account password securely via their personal profile page.
- Direct editing of immutable identity attributes (Name, User ID, Email, Role) is restricted to authorized Administrators to safeguard academic integrity.

### 5.4 Form Validation & Error Feedback
- **Instant Client-Side Feedback:** All input forms feature live client-side validation rules (regex email validation, 9-10 digit mobile numbers, strong password complexity hints).
- **Human-Readable Error Messages:** Cryptic error codes and database stack traces are replaced by clear, actionable notices (e.g., *"An account with email address 'john@example.com' already exists"*).
- **Visual Success Alerts:** Successful creations and updates display dismissible success cards highlighting created IDs and next steps.

---

## 6. Security & Information Assurance Requirements

### 6.1 Authentication & Credential Storage
- **Password Hashing:** Passwords hashed using **bcryptjs** with **12 salt rounds**. Plain-text passwords are never stored or logged.
- **Password Strength Policy:** Enforces minimum 8 characters containing at least 1 uppercase letter, 1 lowercase letter, 1 digit, and 1 special symbol (`[!@#$%^&*(),.?":{}|<>-#_]`).
- **Identifier-Based Login:** Users authenticate using their system-generated Unique ID (`STU-...`, `ADM-...`) or verified Sri Lankan phone number. Direct email authentication is disabled to prevent credential stuffing.

### 6.2 Token Lifecycle & Session Architecture
- **Dual-Token Architecture:**
  - **Access Token:** Short-lived JWT (15-minute expiration), signed with high-entropy `JWT_SECRET`.
  - **Refresh Token:** Long-lived token (7-day expiration), stored securely in MongoDB (`RefreshToken` collection). Rotated on every refresh request to prevent replay attacks.
- **Transport Security:** Tokens transmitted exclusively through secure HTTP cookies:
  - `HttpOnly: true` (immune to JavaScript XSS access).
  - `SameSite: 'strict'` / `'lax'` (protection against CSRF attacks).
  - `Secure: true` in production (enforcing HTTPS transmission).

### 6.3 Role-Based Access Control (RBAC)
- Multi-tier authorization implemented at the backend middleware layer:
  - `ADMIN`: Unrestricted read/write across all modules, curricula, users, finances, and audit trails.
  - `CENTER_MANAGER`: Branch operations, student lists, course catalog inspection, and physical enrollments.
  - `TEACHER`: Access limited to assigned courses, attendee rosters, and personal schedule.
  - `STUDENT`: Access restricted to personal enrolled courses, payment receipts, and profile.
- Administrative endpoints reject unauthorized tokens with HTTP 403 Forbidden.

### 6.4 Threat Mitigation & Defense-in-Depth
- **Rate Limiting:**
  - Login endpoint (`/api/v1/auth/login`): 5 attempts per 15 minutes per IP.
  - Password reset (`/api/v1/auth/forgot-password`): 3 requests per 15 minutes per IP.
- **Anti-Enumeration Protections:** Password reset requests return generic confirmations regardless of whether the email exists in the database.
- **Reset Token Security:** Reset tokens are generated via `crypto.randomBytes(32)`, stored in the database exclusively as **SHA-256 hashes**, and expire after 60 minutes.
- **HTTP Header Hardening:** **Helmet** configured to enforce HSTS, frameguard (`X-Frame-Options: DENY`), and content security policies.
- **Immutable Audit Logging:** All sensitive security events (`USER_LOGIN`, `USER_REGISTER`, `ACCOUNT_STATUS_CHANGE`, `PASSWORD_RESET`) are logged with actor ID, IP address, user agent, and timestamp.

---

## 7. Compatibility & Portability Requirements

### 7.1 Browser Compatibility
The frontend UI is validated and fully operational across all major evergreen web browsers:
- **Google Chrome** (v115+)
- **Mozilla Firefox** (v115+)
- **Apple Safari** (v16+)
- **Microsoft Edge** (v115+)
- **Mobile Browsers:** Chrome for Android, Safari for iOS.

### 7.2 Responsive Viewport Standards
All application layouts and forms fluidly adapt across modern screen breakpoints:
- **Mobile (XS/SM):** $320\text{px} - 640\text{px}$ (Collapsible sidebars, stacked tables, touch-friendly tap targets $\ge 44\times 44\text{px}$).
- **Tablet (MD):** $641\text{px} - 1024\text{px}$ (Adaptive grids, responsive data tables).
- **Desktop (LG/XL):** $1025\text{px} - 1440\text{px}$ (Full multi-column dashboard views).
- **Ultra-Wide (2XL):** $1440\text{px}+$ (Constrained container widths to prevent horizontal overstretching).

### 7.3 Internationalization & Localization
- **Currency:** Complete native integration for **Sri Lankan Rupees (LKR)** using formatted currency strings (`Rs. 15,000.00`).
- **Telecommunications:** Comprehensive validation and E.164 normalization for all Sri Lankan mobile operators (Dialog, Mobitel, Hutch, Airtel) and fixed landlines (SLT, Lanka Bell).

### 7.4 Containerization & Deployment Portability
- **Docker Multi-Stage Builds:** Multi-stage `Dockerfile` and `Dockerfile.dev` configurations for both backend and frontend.
- **Docker Compose:** Multi-service orchestration (`docker-compose.yml` and `docker-compose.dev.yml`) encapsulating MongoDB, Backend, Frontend, and Nginx reverse proxy.
- **OS Portability:** Runs consistently on Windows, Linux (Ubuntu/Debian), and macOS environments without platform-specific code modifications.

---

## 8. Quality Assurance Verification Matrix

| Requirement Area | Verification Method | Acceptance Criteria | Verified Status |
| :--- | :--- | :--- | :--- |
| **Testing** | Automated Jest runner | 15 test suites, 83 tests passing | **PASS** |
| **Type Safety** | `tsc --noEmit` on both packages | 0 TypeScript errors or warnings | **PASS** |
| **Performance** | Database index verification | Indexes on `userCode`, `email`, `phone`, `code` | **PASS** |
| **Reliability** | Degraded boot simulation & health check | Graceful degraded mode on unreachable DB | **PASS** |
| **Usability** | Interactive form checks & QR generation | Instant validation, QR code rendering & export | **PASS** |
| **Security** | RBAC integration tests | Unauthenticated/Unauthorized requests blocked (401/403) | **PASS** |
| **Compatibility**| Cross-device & responsive viewport testing| Zero horizontal scrolling on $320\text{px}+$ | **PASS** |

