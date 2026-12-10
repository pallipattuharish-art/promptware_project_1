# System Architecture — Emergency Management

## Overview
The **Emergency Management** platform is a modular, independently deployable three-tier system:
1. **Frontend (`frontend/`)**: React + Vite + TypeScript + Tailwind CSS SPA deployed on Vercel.
2. **Admin Portal (`admin/`)**: Independent React + Vite + TypeScript SPA deployed on Vercel for privileged administration.
3. **Backend API (`backend/`)**: Python FastAPI REST API deployed on Render, enforcing JWT verification, RBAC, rate limiting, and orchestrating the 7-agent Gemini AI pipeline.
4. **Database & Auth (`database/`)**: Supabase PostgreSQL with Row Level Security (RLS), atomic `reserve_resource_stock` RPC, and Supabase Realtime.

## Security & Human-in-the-Loop
- Public registration only allows `citizen` or `supplier`. Administrators must be provisioned via Supabase SQL.
- AI agents return structured JSON recommendations stored in `ai_recommendations` with `requires_human_approval = TRUE` and never autonomously place orders or dispatch vehicles.
