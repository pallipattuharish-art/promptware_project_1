# Deployment Guide (Windows 11 PowerShell)

## 1. Supabase Setup
1. Create a project at https://supabase.com.
2. Open **SQL Editor** -> paste `database/schema.sql` -> click **Run**.
3. (Optional for demo) Paste `database/seed.sql` -> click **Run**.
4. In **Project Settings -> API**, copy `Project URL`, `anon public` key, `service_role` key, and `JWT Secret`.

## 2. Backend Deployment on Render
1. Push this repository to GitHub.
2. In Render, create a **New Web Service** connected to your repo, or use `backend/render.yaml`.
3. Root Directory: `backend`
4. Build Command: `pip install -r requirements.txt`
5. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
6. Add all environment variables from `backend/.env.example`.

## 3. Frontend & Admin Deployment on Vercel
- **Frontend**: Import repo in Vercel, set Root Directory to `frontend`, Build Command `npm run build`, Output Directory `dist`, and add `frontend/.env.example` variables.
- **Admin**: Create a second Vercel project, set Root Directory to `admin`, Build Command `npm run build`, Output Directory `dist`, and add `admin/.env.example` variables.
- Update `FRONTEND_URL` and `ADMIN_URL` in Render to match your Vercel URLs.
