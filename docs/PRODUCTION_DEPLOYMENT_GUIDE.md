# EnglishGate LMS — Production Deployment Guide & Release Runbook

**Release Version:** 3.0.0 (Production Ready)  
**Target Environment:** Linux VPS (Ubuntu 22.04 / 24.04 LTS), Docker Engine, or Kubernetes  
**Platform:** Next.js 16 Production Frontend, Node.js 20+ Express Backend, MongoDB 7.0+, Nginx Reverse Proxy

---

## 1. System Architecture Overview

The production architecture consists of four tightly integrated tiers designed for high performance, zero downtime, and low latency:

```
                  [ Clients: Browsers & Mobile Devices ]
                                    │
                                    ▼ HTTPS (Port 443)
                      [ Nginx High-Performance Proxy ]
                     ├─ Gzip Level 6 Compression
                     ├─ Static Asset Caching (/_next/static/ - 1yr immutable)
                     ├─ Rate Limiting & SSL/TLS Termination
                     │
         ┌───────────┴───────────────────────────────┐
         ▼                                           ▼
[ Next.js 16 Frontend ]                    [ Express.js Backend API ]
 - Node.js Container (Port 3000)            - Node.js Container (Port 5000)
 - 45 Pre-rendered Static/Dynamic Routes    - Pre-compiled TypeScript (dist/server.js)
 - React 19 Client-Side Hydration           - Connection Pool: 50 Max / 10 Min
                                                     │
                                                     ▼
                                            [ MongoDB Database ]
                                             - Replica Set / Atlas / Local (Port 27017)
                                             - Multi-field Compound Indexing
                                                     │
                                            ┌────────┴────────┐
                                            ▼                 ▼
                                    [ Zoom Live API ]  [ oZoneSender SMS ]
                                     Server-to-Server    Bulk Gateway
```

---

## 2. Production Environment Variables Checklist

### 2.1 Backend Environment (`backend/.env`)

```env
# Node Environment
NODE_ENV=production
PORT=5000
API_PREFIX=/api/v1

# Security & CORS
CLIENT_URL=https://lms.englishgate.lk
COOKIE_SECRET=generate_a_random_64_character_hex_string_here

# JWT Authentication
JWT_SECRET=generate_a_high_entropy_32_plus_character_secret_here
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=generate_another_high_entropy_32_plus_character_secret_here
JWT_REFRESH_EXPIRES_IN=7d

# MongoDB Enterprise / Atlas Database Connection
MONGODB_URI=mongodb://englishgate_admin:secure_password@mongodb_host:27017/englishgate_lms?authSource=admin&replicaSet=rs0

# Zoom Live Classroom Integration (Server-to-Server OAuth)
ZOOM_ACCOUNT_ID=your_zoom_account_id
ZOOM_CLIENT_ID=your_zoom_client_id
ZOOM_CLIENT_SECRET=your_zoom_client_secret
ZOOM_WEBHOOK_SECRET_TOKEN=your_zoom_webhook_token
ZOOM_API_BASE_URL=https://api.zoom.us/v2

# oZoneSender SMS Gateway (https://portal.ozonesender.com)
OZONESENDER_API_KEY=your_ozonesender_api_key
OZONESENDER_USER_ID=your_ozonesender_user_id
OZONESENDER_SENDER_ID=EnglishGate
OZONESENDER_API_URL=https://api.ozonesender.com/v1/send/

# Institute Localization
INSTITUTE_NAME=EnglishGate
INSTITUTE_CURRENCY=LKR
DEFAULT_TIMEZONE=Asia/Colombo
```

### 2.2 Frontend Environment (`frontend/.env.production`)

```env
NODE_ENV=production
NEXT_PUBLIC_API_URL=https://lms.englishgate.lk/api/v1
```

---

## 3. Production Deployment Options

### Option A: Docker Compose Multi-Container Stack (Recommended)

Docker Compose orchestrates MongoDB, Backend, Frontend, and Nginx with automatic health probes and restart policies:

```bash
# 1. Clone repository and navigate to root directory
cd EnglishGate_LMS

# 2. Configure production environment files
cp .env.example .env

# 3. Build optimized production containers and launch in background
docker compose -f docker-compose.yml up -d --build

# 4. Verify running health status of all containers
docker compose ps

# 5. Inspect container logs
docker compose logs -f backend
```

---

### Option B: Bare-Metal / VPS Deployment with PM2 & Nginx

#### Step 1: Compile Backend
```bash
cd backend
npm install --production=false
npm run build
```
*Output: Production code compiled cleanly to `backend/dist/server.js`.*

#### Step 2: Compile Frontend
```bash
cd ../frontend
npm install --production=false
npm run build
```
*Output: Next.js production build created in `frontend/.next` with 45 static and dynamic routes.*

#### Step 3: Run with PM2 Process Manager
Create `ecosystem.config.js` in the project root:
```javascript
module.exports = {
  apps: [
    {
      name: 'englishgate-backend',
      cwd: './backend',
      script: 'dist/server.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
    },
    {
      name: 'englishgate-frontend',
      cwd: './frontend',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
```

Launch with PM2:
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

---

## 4. Production Performance Tuning

1. **Database Connection Pool:**
   - `maxPoolSize: 50` connections.
   - `minPoolSize: 10` warm connections.
   - Socket timeout set to 30,000ms.
2. **Reverse Proxy Caching:**
   - Static assets (`/_next/static/`) are cached in Nginx with 1-year immutable headers (`Cache-Control: "public, max-age=31536000, immutable"`).
   - Gzip compression level 6 reduces network payload sizes by ~70%.
3. **Bulk SMS Batch Safety:**
   - Course and all-user broadcasts utilize memory de-duplication (`Set<string>`) and `Promise.allSettled()` to prevent socket starvation.

---

## 5. Production Health Probes & Monitoring

- **Application Liveness Probe:** `GET /api/v1/health` (HTTP 200, latency $\le 15\text{ ms}$)
- **Database Diagnostic Probe:** `GET /api/v1/health/database` (Provides real-time connection state, host, and ping latency)
- **SMS Gateway Status:** `GET /api/v1/sms/status` (Masked credentials and active sender ID verification)
