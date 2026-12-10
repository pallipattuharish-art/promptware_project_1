# Database Setup (Supabase PostgreSQL)

## 1. Apply the Schema
1. Open your Supabase project dashboard.
2. Go to **SQL Editor** -> **New query**.
3. Copy and paste the contents of `database/schema.sql` and click **Run**.

## 2. Optional: Load Simulated Demo Data
For hackathon or local demonstrations, run `database/seed.sql` in the SQL Editor.
All seeded records have `is_simulated = TRUE` and are prefixed with `[SIMULATED]` so they are never confused with real-world incidents.

## 3. Enable Realtime
In Supabase Dashboard -> **Database** -> **Replication**, enable Realtime for:
- `emergencies`
- `emergency_requests`
- `notifications`
- `deliveries`

## 4. Provisioning an Administrator Account
Users cannot self-promote to `admin` via signup (`handle_new_user()` blocks privileged roles).
To promote a trusted user to `admin`, run this in the Supabase SQL Editor:
```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'admin@yourdomain.com';
```
