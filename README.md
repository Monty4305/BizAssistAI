# BizAssist AI — Intelligent Business Assistant & Lead Automation Platform

> **Assessment Note:** Built for the Codenixia Round-1 AI / LLM / Automation Internship Practical Assessment.  
> **Demonstration Data Notice:** The seeded business (*ApexTech Academy & Solutions*) is a fictional IT training and software services company used strictly for demonstration and does not represent official Codenixia information. All business details are editable via the Admin Dashboard.

## Overview

**BizAssist AI** is a full-stack, production-oriented web platform that combines a dynamic public business website, a real Google Gemini-powered multilingual chatbot (English, Hindi, Hinglish), a consent-first lead capture pipeline, an atomic Python automation engine, and a JWT-protected Admin Console.

## Live Production URLs

- **Public Website (Vercel):** https://biz-assist-ai-ten.vercel.app
- **Admin Login (Vercel):** https://biz-assist-ai-ten.vercel.app/admin/login
- **Backend API (Render):** https://bizassist-ai-backend-ohtx.onrender.com
- **Swagger API Docs:** https://bizassist-ai-backend-ohtx.onrender.com/docs
- **GitHub Repository:** https://github.com/Monty4305/BizAssistAI

> **Note on Render Free Tier:** The backend runs on Render's Free plan and may experience a ~30–50 second cold start after inactivity.
> **Evaluator Access:** Administrator credentials are configured strictly in Render environment variables and are never committed to GitHub. Share temporary evaluator credentials separately through secure submission notes.

## Assessment Requirement Mapping

| Mandatory Requirement | Implementation in BizAssist AI |
|---|---|
| 1. AI Assistant / Chatbot (Real LLM) | `google-genai` SDK calling configurable `GEMINI_MODEL`, grounded in active SQL `knowledge_base` entries, structured Pydantic JSON output, multilingual support, explicit error reporting when unconfigured. |
| 2. Lead Capture System | Reusable `LeadForm` on website (`source=website`) & inside chatbot (`source=chatbot`), frontend + backend Pydantic validation, explicit consent checkbox + UTC timestamp, idempotency duplicate protection. |
| 3. Persistent Data Storage | 8 normalized SQLAlchemy tables (`admins`, `business_settings`, `knowledge_base`, `chat_sessions`, `chat_messages`, `leads`, `follow_up_tasks`, `automation_logs`) with Alembic migrations for PostgreSQL (Supabase) and SQLite. |
| 4. Working Automation Workflow | Primary atomic transaction: Lead creation -> automatic 24-hour `FollowUpTask` -> `AutomationLog` (`Success`). Secondary isolated SMTP email workflow logs actual `Success`, `Failed`, or `Skipped` status without risking lead loss. |
| 5. Dashboard / Admin View | JWT-protected Admin Console with Overview KPIs & Recharts analytics, Lead Management (+ CSV export), Conversation Inspector, Follow-up Tasks, Automation Logs, Knowledge Base CRUD, and Business Settings editor. |
| 6. Publicly Deployable | Configured for Vercel (`frontend/vercel.json`), Render (`render.yaml`), and Supabase PostgreSQL (`DATABASE_URL` normalization + Alembic migrations). |

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React
- **Backend**: Python 3.13 (3.11+ compatible), FastAPI, SQLAlchemy 2.x, Pydantic v2, Alembic, PyJWT, bcrypt, `google-genai`
- **Database**: PostgreSQL (Supabase) in production; SQLite supported for local development and pytest

## Project Structure

```text
BizAssistAI/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, lifespan seeding
│   │   ├── config.py            # Environment settings & DB URL normalization
│   │   ├── database.py          # SQLAlchemy engine & session dependency
│   │   ├── seed.py              # Standalone seed CLI
│   │   ├── models/              # 8 normalized SQLAlchemy models
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── routers/             # Public, chat, lead, auth, and admin routers
│   │   ├── services/            # AI, knowledge retrieval, lead, automation, email, dashboard
│   │   └── security/            # JWT auth, bcrypt hashing, rate limiter, sanitization
│   ├── migrations/              # Alembic migration environment & initial schema
│   ├── tests/                   # Pytest automated test suite
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/          # ChatbotWidget, LeadForm, StatusBadge, ProtectedRoute
│   │   ├── context/             # AuthContext, BusinessContext
│   │   ├── hooks/               # useDebounce
│   │   ├── layouts/             # PublicLayout, AdminLayout
│   │   ├── pages/               # HomePage + 8 Admin pages
│   │   └── services/            # Axios client & typed API wrappers
│   ├── package.json
│   ├── vercel.json
│   └── .env.example
├── docs/
│   ├── architecture.md
│   ├── architecture.svg
│   ├── database-design.md
│   ├── api-documentation.md
│   ├── deployment-guide.md
│   ├── demo-video-script.md
│   └── interview-preparation.md
├── render.yaml
└── .gitignore
```

## Local Installation & Startup

### 1. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env` and set at minimum:
- `GEMINI_API_KEY=<your-google-ai-studio-key>`
- `GEMINI_MODEL=gemini-3.5-flash-lite`
- `JWT_SECRET=<random-secret-at-least-32-chars>`
- `ADMIN_EMAIL=<your-admin-email>`
- `ADMIN_PASSWORD=<your-admin-password>`

Run migrations and start FastAPI:
```powershell
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Swagger UI will be available at `http://localhost:8000/docs`.

### 2. Frontend Setup

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173`.

## Testing

Run backend automated tests (mocks external Gemini & SMTP calls):
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

Verify frontend TypeScript check & production build:
```powershell
cd frontend
npm run build
```

## Documentation Index

- [System Architecture](docs/architecture.md) & [Architecture Diagram](docs/architecture.svg)
- [Database Design](docs/database-design.md)
- [REST API Documentation](docs/api-documentation.md)
- [Deployment Guide (Supabase + Render + Vercel)](docs/deployment-guide.md)
- [Local Verification Report](docs/local-verification-report.md)
- [Production Verification Report](docs/production-verification-report.md)
- [5–7 Minute Demo Video Script](docs/demo-video-script.md)
- [Interview Preparation Q&A](docs/interview-preparation.md)

## Security Considerations & Known Limitations

- **API Key Isolation**: `GEMINI_API_KEY` and `SMTP_PASSWORD` are strictly server-side; missing AI credentials trigger an explicit `503 AI_NOT_CONFIGURED` response instead of fake responses.
- **Conversation Isolation**: Chat sessions require a secret `session_token` verified with `secrets.compare_digest`.
- **Single-Instance Rate Limiting**: The built-in sliding-window rate limiter (`app/security/rate_limit.py`) uses in-memory storage; multi-worker production deployments should swap in Redis.
- **Keyword Knowledge Retrieval**: Knowledge base retrieval uses weighted SQL + keyword/tag scoring; future versions can add vector embeddings (`pgvector`) for very large document corpora.
