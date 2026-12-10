# EMERGENCY MANAGEMENT
## AI-Powered Disaster Response & Supply Chain Coordination Platform

## 1. Project Introduction
**Emergency Management** is a full-stack disaster response, supply chain coordination, and resource optimization platform designed to help emergency teams, regional suppliers, logistics coordinators, and citizens coordinate critical relief during disasters.

## 2. Problem Statement
During floods, earthquakes, cyclones, landslides, and supply disruptions, coordinating essential supplies is hindered by damaged infrastructure, blocked routes, inventory blind spots, and fragmented communication.

## 3. Proposed Solution
A unified, role-based platform combining real-time Supabase PostgreSQL operations, Google Maps route advisory, modular weather monitoring, and a 7-agent Google Gemini AI collaboration pipeline with mandatory human-in-the-loop approval.

## 4. Features
- **Professional Landing Page**: Real database-backed metrics, AI architecture overview, and instant SOS/Command Center entry.
- **Role-Based Authentication**: Citizen, Emergency Responder, Supplier, Logistics Coordinator, and Administrator via Supabase Auth & FastAPI JWT verification.
- **Citizen SOS & Shelters**: Consent-based GPS SOS submission, duplicate protection, status tracking, and shelter directory.
- **Emergency Command Center**: 6 live KPIs, interactive Google Maps incident view, Recharts analytics, and search/filter/sort.
- **7-Agent AI System**: Weather, Assessment, Resource Allocation, Route Optimization, Supplier Coordination, Logistics Monitoring, and Coordination Agents + Natural Language Assistant.
- **Atomic Inventory & Supplier Portal**: PostgreSQL row-locked stock reservations (`reserve_resource_stock`), expiry tracking, and order approval workflow.
- **Logistics & Fleet**: Vehicle registry, recorded GPS checkpoints, delivery status, and Google Maps Routes API evaluation.
- **Independent Admin Portal**: Separate deployable admin app for user/role management, AI monitoring, and audit logs.

## 5. Technology Stack
- **Frontend & Admin**: React 18, Vite, TypeScript, Tailwind CSS, React Router, Lucide React, Recharts, Axios, React Hook Form + Zod.
- **Backend**: Python 3.12, FastAPI, Pydantic, SlowAPI, Google GenAI SDK (`google-genai`), HTTPX.
- **Database & Auth**: Supabase PostgreSQL, Supabase Auth, Supabase Realtime, Row Level Security (RLS).
- **Deployment**: Vercel (Frontend & Admin), Render (Backend), Supabase (Database), GitHub (Source Control).

## 6. Architecture
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## 7. Complete Folder Structure
- `frontend/` — Main Citizen, Responder, Supplier & Coordinator web application
- `admin/` — Independently deployable Administrator portal
- `backend/` — FastAPI REST API & 7-Agent AI orchestrator
- `database/` — PostgreSQL schema, migrations, RLS policies, and `[SIMULATED]` seed data
- `docs/` — Architecture, API, Database, AI Agents, and Deployment guides

## 8. Database Schema
See [database/schema.sql](database/schema.sql) and [docs/DATABASE.md](docs/DATABASE.md).

## 9. AI Agent Architecture
See [docs/AI_AGENTS.md](docs/AI_AGENTS.md).

## 10. API Documentation
See [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

## 11–14. Local Installation, Environment Setup & Run Commands (Windows 11 PowerShell)

### Backend
```powershell
cd backend
cp .env.example .env
# Fill in your keys in backend/.env
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend
```powershell
cd frontend
cp .env.example .env
# Fill in your keys in frontend/.env
npm.cmd install
npm.cmd run dev
```

### Admin Portal
```powershell
cd admin
cp .env.example .env
npm.cmd install
npm.cmd run dev
```

## 15. Testing Instructions
```powershell
# Backend tests
cd backend
pytest

# Frontend tests & production build
cd frontend
npm.cmd test
npm.cmd run build

# Admin production build
cd admin
npm.cmd run build
```

## 16–20. GitHub, Vercel, Render, Supabase & Google API Configuration
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [database/README.md](database/README.md).

## 21. Known Limitations
- External integrations (Gemini AI, Google Maps Routes/JS, OpenWeatherMap, Supabase) require valid API keys in `.env` files; when unconfigured, endpoints honestly report `configured: false` rather than fabricating data.
- SMS/Email/Push alerts beyond Supabase Realtime notifications are not enabled unless an external provider (e.g., Twilio/Resend) is integrated.

## 22. Future Improvements
- Offline-first PWA support for field responders.
- Multi-language localization for citizen SOS forms.
- Automated webhook alerts to external emergency dispatch gateways.
