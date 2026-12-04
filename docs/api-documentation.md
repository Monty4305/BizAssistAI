# BizAssist AI — REST API Documentation

Interactive Swagger UI is automatically available at `/docs` and ReDoc at `/redoc` when the FastAPI backend is running.

## Public Endpoints

### `GET /api/health`
Verifies backend liveness, database connectivity (`SELECT 1`), and whether `GEMINI_API_KEY` is configured (without exposing any secret).

### `GET /api/public/business-info`
Returns `settings` (`business_settings`), active `knowledge` entries ordered by `display_order`, `suggested_questions`, and `ai_configured`.

### `POST /api/chat/sessions`
Creates a new chat session and returns `{ session_id, session_token, welcome_message, suggested_questions, started_at }`.

### `GET /api/chat/sessions/{session_id}/messages`
Requires `X-Session-Token` header (or `session_token` query parameter) matching the session's secret token. Returns conversation history. Returns `401`/`403` otherwise.

### `POST /api/chat/message`
Rate-limited per IP. Body: `{ session_id, session_token, message }`.
Returns structured Gemini response:
```json
{
  "session_id": "uuid",
  "reply": "AI-generated response",
  "intent": "course_enquiry",
  "show_lead_form": true,
  "suggested_service": "Python Full-Stack & FastAPI Mastery Course",
  "suggested_questions": ["..."],
  "created_at": "2026-12-04T05:30:00Z"
}
```
Error codes: `503 AI_NOT_CONFIGURED` (missing `GEMINI_API_KEY`), `429 AI_QUOTA_EXCEEDED`, `504 AI_TIMEOUT`, `502 AI_UPSTREAM_ERROR`.

### `POST /api/leads`
Rate-limited per IP. Validates `full_name`, `email`, `mobile`, `interested_service`, optional `message`, `consent_given: true`, `source` (`website` | `chatbot`), optional `chat_session_id` + `chat_session_token`, and `idempotency_key`.
Returns `201 Created` on new lead (`200 OK` with `duplicate_prevented: true` on idempotent retry).

---

## Authentication Endpoints

### `POST /api/auth/login`
Rate-limited per IP. Body: `{ email, password }`. Returns `{ access_token, token_type, expires_in_seconds, admin }`.

### `GET /api/auth/me`
Bearer JWT required. Returns authenticated admin profile.

### `POST /api/auth/logout`
Bearer JWT required. Confirms logout.

---

## Protected Admin Endpoints (Bearer JWT Required)

- `GET /api/admin/dashboard/overview`: KPI totals, 14-day trend, status distribution, recent enquiries, recent automations.
- `GET /api/admin/leads`: Query params `q`, `status`, `service`, `source`, `date_from`, `date_to`, `page`, `page_size`.
- `GET /api/admin/leads/export`: Downloads filtered leads as CSV.
- `GET /api/admin/leads/{lead_id}`: Detailed lead record with follow-up task and automation logs.
- `PATCH /api/admin/leads/{lead_id}/status`: Body `{ status }` (`New` | `Contacted` | `Qualified` | `Converted` | `Closed`).
- `GET /api/admin/conversations`: Paginated chat session list with linked lead summary.
- `GET /api/admin/conversations/{session_id}`: Full transcript and linked leads.
- `GET /api/admin/automation-logs`: Paginated execution audit trail (`status`, `workflow_name`).
- `GET /api/admin/tasks`: Paginated follow-up tasks (`status`, `overdue_only`).
- `PATCH /api/admin/tasks/{task_id}/complete` / `reopen`: Updates task completion state.
- `GET /api/admin/knowledge`, `POST /api/admin/knowledge`, `PATCH /api/admin/knowledge/{id}`, `DELETE /api/admin/knowledge/{id}`: Knowledge base CRUD.
- `GET /api/admin/settings`, `PUT /api/admin/settings`: Business configuration CRUD.
