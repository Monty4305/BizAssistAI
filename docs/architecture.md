# BizAssist AI — System Architecture

![BizAssist AI System Architecture](./architecture.svg)

## 1. High-Level Overview

BizAssist AI uses a three-tier client-server architecture designed for clean separation of concerns, strict API key protection, and cloud deployment across Vercel, Render, and Supabase:

1. **Presentation Layer (`frontend/` — React + Vite + Tailwind CSS)**:
   - Serves the public business website (services, training courses, pricing, FAQ, contact form), the floating multilingual AI chatbot widget (`ChatbotWidget`), and the JWT-protected Admin Dashboard.
   - Communicates exclusively with the FastAPI backend over HTTPS using Axios (`VITE_API_BASE_URL`). Never holds Gemini API keys, database credentials, or SMTP passwords.

2. **Application & Automation Layer (`backend/` — FastAPI + SQLAlchemy + Google Gen AI SDK)**:
   - **Security & Validation**: Enforces CORS allowlists (`FRONTEND_URL`), Pydantic input/output schemas, sliding-window IP rate limiting on public endpoints, control-character sanitization, and HS256 JWT authentication for `/api/admin/*`.
   - **AI & Knowledge Service (`app/services/ai_service.py`, `knowledge_service.py`)**: Scores and retrieves active `knowledge_base` rows plus `business_settings` from the database, loads the last 10 messages of the verified chat session, constructs a hardened system prompt, and calls the Google Gemini API (`GEMINI_MODEL`) via `google-genai`.
   - **Lead Capture & Automation Engine (`app/services/lead_service.py`, `automation_service.py`)**: Validates consent and idempotency keys, commits the new lead, a 24-hour `FollowUpTask`, and a primary `AutomationLog` atomically in one database transaction, then dispatches the optional SMTP email notification in an isolated step so email errors never cause lead loss.

3. **Persistence Layer (`PostgreSQL` on Supabase / `SQLite` for local dev & tests)**:
   - Managed with SQLAlchemy 2.x models and Alembic migrations (`backend/migrations/`).

## 2. End-to-End Request Flows

### A. AI Chatbot Conversation Flow
1. Visitor opens the chat widget -> Frontend calls `POST /api/chat/sessions` -> Backend returns `session_id`, a cryptographically random `session_token`, the live `chatbot_welcome_message`, and suggested questions.
2. Visitor sends a question -> Frontend calls `POST /api/chat/message` with `session_id`, `session_token`, and `message`.
3. Backend verifies the token with `secrets.compare_digest`, checks `GEMINI_API_KEY` (raising an explicit `503 AI_NOT_CONFIGURED` if absent), retrieves relevant active `knowledge_base` entries and up to 10 recent messages, and calls Gemini with `response_schema=StructuredAIResponse`.
4. Backend validates the JSON response (`reply`, `intent`, `show_lead_form`, `suggested_service`, `suggested_questions`), stores both user and assistant messages, and returns the payload.
5. Note: Detecting `show_lead_form: true` renders the inline `LeadForm` in the chat UI—it **never** auto-creates a lead without explicit user submission and consent.

### B. Lead Capture & Automation Flow
1. Visitor submits the website form or inline chat form with `consent_given: true` and a client-generated `idempotency_key`.
2. `POST /api/leads` verifies rate limits, Pydantic field rules, and optional `chat_session_id` + `chat_session_token`.
3. `create_lead_with_automation` checks for an existing `idempotency_key` (or identical email + service within 2 minutes). If new, it inserts `Lead`, `FollowUpTask` (`due_at = created_at + 24h`), and primary `AutomationLog` (`Success`) in one atomic commit.
4. `run_secondary_email_automation` checks SMTP configuration and logs `Success`, `Failed`, or `Skipped` in `automation_logs`.
