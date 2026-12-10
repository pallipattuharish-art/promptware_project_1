# API Documentation — Emergency Management

Base URL: `http://localhost:8000/api` (or your Render deployment URL).
All protected routes require `Authorization: Bearer <supabase_access_token>`.

## Health & Public
- `GET /api/health` — Returns API health and integration configuration booleans.
- `GET /api/public/stats` — Returns real database-backed counts for the landing page.

## Authentication
- `GET /api/auth/me` — Returns current user's profile and authoritative role.
- `PUT /api/auth/me` — Updates current user's profile fields (`full_name`, `phone`, `organization`, `region`).

## Emergencies & Citizen SOS
- `GET /api/emergencies` — Search, filter (`category`, `severity`, `status`, `region`), sort, and paginate emergencies.
- `POST /api/emergencies` — Create emergency incident (`emergency_responder`, `logistics_coordinator`, `admin`).
- `GET /api/emergencies/{id}` — Fetch single emergency.
- `PUT /api/emergencies/{id}` — Update emergency.
- `DELETE /api/emergencies/{id}` — Delete emergency (`admin` only).
- `GET /api/emergencies/requests` — List SOS requests (citizens see own; staff see all).
- `POST /api/emergencies/requests` — Submit citizen SOS with duplicate-submission protection.
- `PATCH /api/emergencies/requests/{id}/status` — Update SOS status and notify citizen.
- `GET /api/emergencies/shelters` — List open/available shelters.

## Resources & Inventory
- `GET /api/resources` — Search, filter by category/location, sort by quantity, paginate.
- `POST /api/resources` — Add resource (`supplier`, `emergency_responder`, `logistics_coordinator`, `admin`).
- `PUT /api/resources/{id}` — Update resource and trigger low-stock notification if below threshold.
- `POST /api/resources/{id}/reserve` — Atomic stock reservation via PostgreSQL `reserve_resource_stock` RPC.
- `DELETE /api/resources/{id}` — Delete resource (`logistics_coordinator`, `admin`).

## Suppliers & Orders
- `GET /api/suppliers` — List suppliers (owners see own; coordinators/admins see all).
- `POST /api/suppliers` — Register supplier profile.
- `PUT /api/suppliers/{id}` — Update supplier profile.
- `DELETE /api/suppliers/{id}` — Delete supplier (`admin` only).
- `GET /api/orders` — List supply orders.
- `POST /api/orders` — Create draft supply order (`pending_approval`).
- `POST /api/orders/{id}/approve` — Human coordinator approves order (`logistics_coordinator`, `admin`).
- `POST /api/orders/{id}/respond` — Supplier accepts, rejects, dispatches, or marks delivered.

## Logistics, Vehicles & Routes
- `GET /api/vehicles` / `POST /api/vehicles` — List and register vehicles.
- `GET /api/deliveries` / `POST /api/deliveries` — List and schedule deliveries.
- `POST /api/deliveries/{id}/location` — Record verified GPS checkpoint and delivery status.
- `POST /api/logistics/routes` — Calculate primary and alternative routes via Google Maps Routes API.

## Notifications
- `GET /api/notifications` — Fetch notifications for user or role.
- `PATCH /api/notifications/{id}/read` — Mark notification as read.

## AI Multi-Agent Endpoints
- `POST /api/ai/assess-emergency` — Run Emergency Assessment Agent.
- `POST /api/ai/allocate-resources` — Run Resource Allocation Agent against real inventory.
- `POST /api/ai/optimize-route` — Run Route Optimization Agent with Google Routes API.
- `POST /api/ai/generate-response-plan` — Execute full 7-agent collaboration workflow and save pending recommendation.
- `POST /api/ai/assistant` — Natural Language Command Center Assistant grounded in live DB records.
- `GET /api/ai/recommendations` — List AI recommendations.
- `POST /api/ai/recommendations/{id}/review` — Human coordinator approves or rejects AI recommendation.

## Admin
- `GET /api/admin/analytics` — Operational KPIs and category aggregations.
- `GET /api/admin/users` — Paginated user list (`admin` only).
- `PUT /api/admin/users/{id}/role` — Update user role (`admin` only).
- `GET /api/admin/audit-logs` — Immutable security audit logs (`admin` only).
- `GET /api/admin/ai-runs` — AI agent execution history and error logs.
