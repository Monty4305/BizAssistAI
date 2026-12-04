# BizAssist AI — Assessment Interview Preparation Guide

This guide explains the key architectural decisions and code paths in BizAssist AI so you can confidently explain every component during a technical interview.

---

### 1. Why did you choose FastAPI for the backend?
- **Native Pydantic v2 integration**: FastAPI automatically validates all incoming request payloads (like lead consent, phone format, message length) and serializes structured responses with zero boilerplate.
- **Automatic OpenAPI / Swagger Docs**: `/docs` and `/redoc` are generated directly from type annotations and Pydantic schemas, making API testing and evaluation straightforward.
- **Clean dependency injection**: `Depends(get_db)` and `Depends(get_current_admin)` cleanly separate database session lifecycle and JWT authentication from route business logic.
- **Performance & typing**: ASGI-ready with Uvicorn, clean separation of routers, schemas, models, security, and services.

---

### 2. Why did you choose Google Gemini and the `google-genai` SDK?
- **Official supported SDK**: We used `google-genai` (not the deprecated `google-generativeai` package) and made the model configurable via `GEMINI_MODEL` (e.g., `gemini-3.5-flash-lite`) so the app never relies on hardcoded deprecated models.
- **Native Structured JSON Outputs**: Passing `response_mime_type="application/json"` and `response_schema=StructuredAIResponse` lets Gemini return validated fields (`reply`, `intent`, `show_lead_form`, `suggested_service`, `suggested_questions`) that we re-validate with Pydantic before saving or returning to the frontend.
- **Multilingual capability**: Gemini Flash handles English, Hindi, and Hinglish seamlessly at low latency.

---

### 3. How does the chatbot retrieve business knowledge?
- Implemented in `backend/app/services/knowledge_service.py` (`retrieve_relevant_knowledge`).
- It queries **only active** (`is_active=True`) entries from the `knowledge_base` table plus `business_settings`.
- It tokenizes the user's message (removing common English/Hinglish stop words) and computes a weighted relevance score across `title` (4×), `tags` (3×), `category` (3×), and `content` (1×), with baseline priority for `company_info`, `contact_info`, and `business_hours`.
- Because retrieval runs live on every message against SQL, any edit in the Admin Knowledge Base affects the very next chat response with zero code redeployment.
- We intentionally avoided adding a heavy external vector database so deployment remains simple, deterministic, and cost-free on Render + Supabase.

---

### 4. How is conversation context maintained (and isolated)?
- **Context**: When `POST /api/chat/message` runs, `ai_service.py` queries the last `10` (`MAX_HISTORY_MESSAGES`) messages from `chat_messages` for that `session_id` in chronological order and passes them as `types.Content(role="user"|"model", ...)` to Gemini. Bounding history keeps token usage and latency predictable.
- **Isolation**: Each `ChatSession` has both a UUID `id` and a cryptographically random 32-byte `session_token` (`secrets.token_urlsafe(32)`). Public endpoints (`GET /api/chat/sessions/{id}/messages`, `POST /api/chat/message`, and linking a lead to a chat) verify `session_token` using constant-time `secrets.compare_digest`, preventing one visitor from reading or hijacking another visitor's conversation.

---

### 5. What is the automation workflow?
- Implemented in `backend/app/services/lead_service.py` and `backend/app/services/automation_service.py`:
  1. **Primary Workflow (`Lead Capture and Follow-up Automation`)**: Inside a single SQLAlchemy transaction, we insert the validated `Lead`, create a `FollowUpTask` due exactly `lead.created_at + 24 hours` with `status="Pending"`, and record a `Success` entry in `automation_logs`.
  2. **Duplicate protection**: Both `leads.idempotency_key` (unique) and `follow_up_tasks.lead_id` (unique) plus a 2-minute `(email, interested_service)` check ensure retries never create duplicate leads or duplicate tasks.
  3. **Secondary Workflow (`Admin Email Notification`)**: Runs **after** the primary transaction commits. If SMTP env vars are missing, it records `Skipped`; if SMTP accepts the message, it records `Success`; if SMTP fails, it records `Failed` with `error_details`—and the captured lead is never rolled back or lost.

---

### 6. How are leads stored and validated?
- Stored in the `leads` table with `lead_reference` (`LD-YYYYMMDD-XXXXXX`), `full_name`, `email` (`EmailStr`), `mobile` (7–15 digit regex check), `interested_service`, optional `message`, `consent_given` (must be `True`), `consent_timestamp` (UTC), `source` (`website` | `chatbot`), optional `chat_session_id` FK, `status` (default `New`), and `idempotency_key`.
- Importantly, the AI assistant **never** creates a lead automatically when it detects interest—it only displays the inline `LeadForm`, and a lead is created only after explicit user submission with consent.

---

### 7. How is the admin dashboard secured?
- Passwords are hashed with `bcrypt` (12 salt rounds) in `app/security/auth.py` — never stored in plaintext or hardcoded in source code.
- Initial admin setup reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from environment variables via `seed_service.py`.
- Login (`POST /api/auth/login`) is rate-limited per IP and issues an HS256 JWT (`PyJWT`) with `exp` expiry (`JWT_EXPIRE_MINUTES`).
- Every `/api/admin/*` route depends on `get_current_admin`, which validates the Bearer JWT signature, expiry, and `is_active` flag in the database.
- Frontend wraps `/admin/*` in `ProtectedRoute`, clearing expired/invalid tokens on `401`.

---

### 8. How are API keys and secrets protected?
- `GEMINI_API_KEY`, `JWT_SECRET`, `DATABASE_URL`, and `SMTP_PASSWORD` exist **only** in backend environment variables (`.env` locally, Render Secrets in production) and are excluded from Git via `.gitignore`.
- The React frontend only receives `VITE_API_BASE_URL` and boolean `ai_configured` from `/api/health` or `/api/public/business-info` — never any secret key.
- Error handlers return safe client messages and never echo credentials or stack traces.

---

### 9. What happens if Gemini fails or `GEMINI_API_KEY` is missing?
- **Missing key**: `ai_service.py` raises HTTP `503` with `code: "AI_NOT_CONFIGURED"` and a clear explanation. It **never** silently substitutes canned fake answers.
- **Quota exceeded (`429` / `RESOURCE_EXHAUSTED`)**: Caught from `google.genai.errors.APIError` and mapped to HTTP `429 AI_QUOTA_EXCEEDED`.
- **Timeouts / upstream errors**: Configured via `HttpOptions(timeout=25000)` with a single automatic retry on transient `500`/`503` upstream spikes, and mapped to HTTP `503 AI_TEMPORARILY_UNAVAILABLE`, `504 AI_TIMEOUT`, or `502 AI_UPSTREAM_ERROR`. Database exceptions are caught globally via a `SQLAlchemyError` handler in `app/main.py` so connection strings are never exposed.
- On the frontend, the chatbot displays the error banner and still keeps the "Request Callback" form available so a visitor can submit an enquiry directly.

---

### 10. How does deployment work?
- **Database**: Supabase PostgreSQL (`DATABASE_URL` via IPv4-compatible Session Pooler on port `5432`, normalized to `postgresql+psycopg://` in `app/config.py`), schema applied idempotently via `alembic upgrade head`.
- **Backend**: Render Free-tier Web Service using `render.yaml` (`plan: free`, `rootDir: backend`, build runs `pip install -r requirements.txt && pip check && alembic upgrade head`, start runs `uvicorn app.main:app`, health check on `/api/health`, CORS restricted to `FRONTEND_URL`). `requirements.txt` uses PEP 508 platform markers so Linux production installs patched `cryptography>=51.0.0,<52.0.0` while preserving local Windows compatibility.
- **Frontend**: Vercel static Vite build (`rootDir: frontend`, `npm run build`, `vercel.json` SPA rewrite so React Router `/admin/*` paths work on refresh).

---

### 11. What are the current limitations and future enhancements?
- **Rate limiter scope**: Currently an in-memory sliding window (`app/security/rate_limit.py`), which works for a single Render instance; scaling to multiple workers would require Redis-backed rate limiting.
- **Knowledge retrieval**: Uses weighted keyword/tag matching rather than semantic embeddings; works great for structured SME knowledge bases, while very large document sets could benefit from `pgvector` semantic search in the future.
- **Single-tenant configuration**: Configured for one business per deployment (`business_settings`), though easily extendable to multi-tenant with a `tenant_id` column.
