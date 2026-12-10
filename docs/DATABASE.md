# Database Documentation — Supabase PostgreSQL

The complete schema is defined in `database/schema.sql`.

## Tables (17)
1. `profiles` — User accounts linked to `auth.users`, storing `role` (`citizen`, `emergency_responder`, `supplier`, `logistics_coordinator`, `admin`).
2. `emergencies` — Active and historical disaster incidents (`is_simulated` flag for demo data).
3. `emergency_requests` — Citizen SOS requests with `duplicate_hash` and `location_consent`.
4. `emergency_updates` — Status timeline notes on emergencies and SOS requests.
5. `suppliers` — Registered relief suppliers.
6. `resources` — Relief inventory with `quantity`, `reserved_quantity`, `reorder_threshold`, and `chk_reserved_le_quantity`.
7. `inventory_movements` — Immutable ledger of stock changes (`restock`, `reserve`, `release`, `dispatch`, `adjustment`).
8. `supply_orders` — Procurement orders requiring coordinator approval.
9. `order_items` — Line items for each supply order.
10. `vehicles` — Fleet vehicles with last recorded location and timestamp.
11. `deliveries` — Scheduled and active relief deliveries.
12. `delivery_locations` — Recorded GPS checkpoint history.
13. `shelters` — Emergency shelter capacity and occupancy.
14. `notifications` — Database-backed alerts for Supabase Realtime.
15. `ai_agent_runs` — Execution logs, latency (`duration_ms`), and error messages for all 7 AI agents.
16. `ai_recommendations` — AI-generated plans awaiting human approval (`pending`, `approved`, `rejected`).
17. `audit_logs` — Security audit trail of sensitive actions.

## Concurrency Safety
`reserve_resource_stock(...)` uses `SELECT ... FOR UPDATE` row-level locking to guarantee stock never goes negative and cannot be double-allocated.
