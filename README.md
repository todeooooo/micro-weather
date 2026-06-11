# 🌤️ Micro Weather Alert System for Farmers

A production-ready, hyper-local weather monitoring and smart farming alert platform — built entirely with **free & open-source** tools. No API keys required.

## ✨ Features

- **Micro-Weather Engine** — IDW interpolation across 9 grid points (5km radius)
- **Elevation Correction** — Lapse rate correction (-0.65°C/100m) via Open-Elevation
- **Smart Alerts** — 6 farming rules checked every 10 minutes via BullMQ
- **Interactive Map** — Leaflet + OpenStreetMap, click to add farms
- **7-Day Forecast** — Hourly + daily charts with WMO weather codes
- **Risk Indicators** — Flood, drought, heat stress, fungal disease, wind damage
- **Email Alerts** — Nodemailer → MailHog (view at localhost:8025)
- **Web Push** — Service Worker + VAPID notifications
- **JWT Auth** — Register/login with bcrypt password hashing
- **Redis Cache** — Weather data cached 15 minutes to avoid API spam

## 🚀 Quick Start

### Prerequisites
- Docker Desktop installed and running
- Git

### 1. Clone and Setup

```bash
git clone <repo>
cd micro-weather
cp .env.example .env
```

### 2. Launch Everything

```bash
docker-compose up --build
```

This will:
1. Start PostgreSQL, Redis, MailHog
2. Build and start NestJS backend
3. Run Prisma migrations automatically
4. Seed demo user + farm (Chiang Mai, Thailand)
5. Build and start Next.js frontend
6. Start Nginx reverse proxy

### 3. Access the App

| Service | URL | Purpose |
|---------|-----|---------|
| 🌐 Web App | http://localhost | Main application |
| 📧 MailHog | http://localhost:8025 | Email notifications |
| 📚 API Docs | http://localhost:3001/docs | Swagger documentation |

### 4. Demo Login

```
Email:    farmer@microweather.local
Password: farmer123
```

## 🏗️ Architecture

```
Browser → Nginx (port 80)
              ├── /api  → NestJS Backend (3001)
              └── /     → Next.js Frontend (3000)

Backend → PostgreSQL (5432) + Redis (6379)
       → Open-Meteo API (free, no key)
       → Open-Elevation API (free, no key)
       → MailHog SMTP (1025)
```

## 🌦️ Micro-Weather Algorithm

1. Generate **9 grid points** around farm (5km radius: center + 8 cardinal/diagonal directions)
2. Fetch **Open-Meteo** for all 9 points in parallel
3. Apply **Inverse Distance Weighting (IDW)**:
   - `W = 1 / distance²`
   - `Value = Σ(Wᵢ × Xᵢ) / ΣWᵢ`
4. Apply **elevation lapse rate correction**: `-0.65°C per 100m`

## 🧠 Alert Rules

| Rule | Condition | Severity |
|------|-----------|----------|
| Heavy Rain | Rain probability > 80% | HIGH |
| Heat Stress | Temperature > 35°C | HIGH |
| Fungus Risk | Humidity > 85% AND rain > 40% | MEDIUM |
| Drought | No rain for > 5 days | CRITICAL |
| Wind Damage | Wind speed > 40 km/h | HIGH |
| Frost Risk | Temperature < 5°C | CRITICAL |

## 📁 Project Structure

```
micro-weather/
├── docker-compose.yml
├── .env.example
├── nginx/
│   └── nginx.conf
├── backend/                # NestJS
│   ├── src/
│   │   ├── auth/
│   │   ├── farms/
│   │   ├── weather/
│   │   │   └── micro-weather.engine.ts  # Core IDW engine
│   │   ├── alerts/
│   │   └── notifications/
│   └── prisma/
│       ├── schema.prisma
│       └── seed.ts
└── frontend/              # Next.js 14
    └── src/
        ├── app/           # App Router pages
        └── components/
            ├── FarmMap.tsx
            ├── WeatherDashboard.tsx
            ├── AlertList.tsx
            └── RiskIndicators.tsx
```

## 🔧 Development

Run services individually:

```bash
# Backend only
cd backend && npm install && npm run start:dev

# Frontend only
cd frontend && npm install && npm run dev
```

## 📡 API Endpoints

```
POST /auth/register     Register new user
POST /auth/login        Login
GET  /auth/me           Get profile

GET  /farms             List farms
POST /farms             Create farm
DELETE /farms/:id       Delete farm

GET  /weather/:farmId   Get micro-weather (IDW interpolated)

GET  /alerts            Get alert logs
GET  /alerts/farm/:id   Get farm alerts

GET  /health            Health check
```

## 🐳 Docker Services

| Service | Image | Port |
|---------|-------|------|
| nginx | nginx:alpine | 80 |
| frontend | node:20-alpine | 3000 |
| backend | node:20-alpine | 3001 |
| postgres | postgres:16-alpine | 5432 |
| redis | redis:7-alpine | 6379 |
| mailhog | mailhog/mailhog | 8025 |

## ⚡ Performance

- Redis cache: 15-minute TTL for weather data
- React Query: 5-minute stale time on frontend
- BullMQ: Async alert processing, no blocking API calls
- Next.js standalone build: Minimal Docker image

---

Built with ❤️ using Open-Meteo, OpenStreetMap, and open-source tools only.
