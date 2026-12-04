# BizAssist AI — Deployment Guide (Supabase + Render + Vercel)

## 1. Prerequisites & Credentials

1. **Google Gemini API Key**: Obtain from Google AI Studio (`https://aistudio.google.com/`). Use a supported Gemini Flash model in `GEMINI_MODEL` (e.g. `gemini-3.5-flash-lite`).
2. **Supabase PostgreSQL**: Create a free Supabase project, click **Connect -> Connection String -> URI**, and choose the **Session Pooler** URI (`postgresql://postgres.<ref>:[PASSWORD]@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require`) for IPv4 compatibility with Render and Alembic migrations.
3. **GitHub Repository**: Push `BizAssistAI/` to GitHub with `.env` excluded by `.gitignore`.
4. **Evaluator / Demo Admin Credentials**: Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` in Render environment variables (never commit real passwords in GitHub). If sharing temporary evaluator access, send those credentials separately via secure assessment submission notes.

---

## 2. Database Setup (Supabase PostgreSQL)

1. Set `DATABASE_URL` in Render (or locally in `backend/.env` when testing against Supabase).
   - Note: `app/config.py` automatically normalizes `postgres://` and `postgresql://` to `postgresql+psycopg://`.
2. During Render build (`buildCommand: pip install -r requirements.txt && alembic upgrade head`), Alembic creates all 8 tables in PostgreSQL.
3. On FastAPI startup (`lifespan`), `ensure_seed_data()` automatically seeds the initial demonstration `business_settings`, `knowledge_base` entries, and the admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` if not yet present.

---

## 3. Backend Deployment (Render)

The root `render.yaml` is pre-configured for Blueprint deployment:

1. In Render, click **New -> Blueprint** (or **New -> Web Service**) and connect your GitHub repository.
2. Verify settings:
   - **Root Directory**: `backend`
   - **Runtime**: Python 3
   - **Build Command**: `pip install -r requirements.txt && alembic upgrade head`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/api/health`
3. Configure Environment Variables in Render:
   - `APP_ENV=production`
   - `DATABASE_URL=<your-supabase-postgres-uri>`
   - `GEMINI_API_KEY=<your-gemini-api-key>`
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - `JWT_SECRET=<random-64-char-secret>`
   - `ADMIN_EMAIL=<your-admin-email>`
   - `ADMIN_PASSWORD=<strong-admin-password>`
   - `FRONTEND_URL=https://<your-vercel-domain>.vercel.app`
   - *(Optional SMTP)*: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `ADMIN_NOTIFICATION_EMAIL`
4. Verify `/api/health` returns `{"status": "ok", "database": "connected", "ai_configured": true}` and `/docs` loads Swagger UI.

---

## 4. Frontend Deployment (Vercel)

`frontend/vercel.json` is pre-configured with SPA rewrites (`/(.*) -> /index.html`) so `/admin` and `/admin/*` routes reload cleanly.

1. In Vercel, click **Add New -> Project** and import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
4. Add Environment Variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`
5. Deploy, copy the generated `https://<your-vercel-domain>.vercel.app` URL, and ensure it matches `FRONTEND_URL` on Render (for CORS).

---

- **Production Deployments Verified:**
  - Frontend (Vercel): `https://biz-assist-ai-ten.vercel.app`
  - Backend (Render): `https://bizassist-ai-backend-ohtx.onrender.com`
  - Swagger Docs: `https://bizassist-ai-backend-ohtx.onrender.com/docs`

## 5. Post-Deployment Verification Checklist

1. Open the Vercel URL -> confirm business name, services, courses, and demo notice load from Render + Supabase.
2. Open the chatbot -> ask `"Tell me about Python training."` -> verify a real Gemini response.
3. Ask to request a callback -> submit the inline lead form -> confirm `LD-...` reference.
4. Visit `/admin/login` -> sign in -> confirm the lead, 24h follow-up task, and automation log appear.
5. Restart the Render service -> reload `/admin` -> confirm all data persists in Supabase PostgreSQL.
