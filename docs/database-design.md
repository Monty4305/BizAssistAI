# BizAssist AI — Database Design

The database schema is normalized across 8 tables managed by SQLAlchemy ORM (`backend/app/models/`) and versioned with Alembic (`backend/migrations/versions/0001_initial_schema.py`). All timestamps are stored in UTC.

## Tables & Columns

### 1. `admins`
Stores administrator accounts for the protected dashboard.
- `id` (INTEGER PK)
- `email` (VARCHAR(255), UNIQUE, INDEXED, NOT NULL)
- `password_hash` (VARCHAR(255), NOT NULL — bcrypt hash)
- `full_name` (VARCHAR(120), NOT NULL)
- `is_active` (BOOLEAN, NOT NULL)
- `created_at`, `updated_at` (TIMESTAMPTZ, NOT NULL)

### 2. `business_settings`
Stores editable business identity and chatbot greeting so the platform can be adapted to any business without code changes.
- `id` (INTEGER PK)
- `business_name`, `tagline`, `business_description`, `business_email`, `business_phone`, `address`, `operating_hours`, `chatbot_welcome_message`, `demo_notice`, `updated_at`

### 3. `knowledge_base`
Stores structured business facts retrieved dynamically by the public website and AI assistant.
- `id` (INTEGER PK)
- `title` (VARCHAR(200), NOT NULL)
- `category` (VARCHAR(50), INDEXED: `company_info`, `services`, `courses`, `pricing`, `business_hours`, `faqs`, `contact_info`, `policies`)
- `content` (TEXT, NOT NULL)
- `tags` (VARCHAR(255), NOT NULL)
- `is_active` (BOOLEAN, INDEXED, NOT NULL)
- `display_order` (INTEGER, NOT NULL)
- `created_at`, `updated_at` (TIMESTAMPTZ, NOT NULL)

### 4. `chat_sessions`
Tracks isolated visitor chat sessions.
- `id` (VARCHAR(36) UUID PK)
- `session_token` (VARCHAR(64), UNIQUE, INDEXED, NOT NULL — secret token preventing cross-session enumeration)
- `visitor_language` (VARCHAR(20), NOT NULL)
- `started_at`, `last_activity_at` (TIMESTAMPTZ, INDEXED, NOT NULL)

### 5. `chat_messages`
Stores individual conversation turns.
- `id` (INTEGER PK)
- `session_id` (VARCHAR(36) FK -> `chat_sessions.id` ON DELETE CASCADE, INDEXED)
- `role` (VARCHAR(20): `user` | `assistant`)
- `content` (TEXT, NOT NULL)
- `intent` (VARCHAR(50), NULLABLE)
- `show_lead_form` (BOOLEAN, NOT NULL)
- `suggested_service` (VARCHAR(150), NULLABLE)
- `created_at` (TIMESTAMPTZ, INDEXED, NOT NULL)

### 6. `leads`
Stores validated, consent-backed enquiries.
- `id` (INTEGER PK)
- `lead_reference` (VARCHAR(32), UNIQUE, INDEXED, e.g. `LD-20261204-A1B2C3`)
- `full_name` (VARCHAR(120), NOT NULL)
- `email` (VARCHAR(255), INDEXED, NOT NULL)
- `mobile` (VARCHAR(20), NOT NULL)
- `interested_service` (VARCHAR(150), INDEXED, NOT NULL)
- `message` (TEXT, NULLABLE)
- `consent_given` (BOOLEAN, NOT NULL)
- `consent_timestamp` (TIMESTAMPTZ, NOT NULL)
- `source` (VARCHAR(20), INDEXED: `website` | `chatbot`)
- `chat_session_id` (VARCHAR(36) FK -> `chat_sessions.id` ON DELETE SET NULL, INDEXED, NULLABLE)
- `status` (VARCHAR(20), INDEXED: `New`, `Contacted`, `Qualified`, `Converted`, `Closed`)
- `idempotency_key` (VARCHAR(100), UNIQUE, NULLABLE)
- `created_at` (TIMESTAMPTZ, INDEXED), `updated_at` (TIMESTAMPTZ)

### 7. `follow_up_tasks`
Stores automatic 24-hour follow-up tasks (1:1 with `leads`).
- `id` (INTEGER PK)
- `lead_id` (INTEGER FK -> `leads.id` ON DELETE CASCADE, UNIQUE, INDEXED — enforces duplicate task prevention at database level)
- `title`, `description`
- `status` (VARCHAR(20), INDEXED: `Pending` | `Completed`)
- `due_at` (TIMESTAMPTZ, INDEXED, NOT NULL)
- `completed_at` (TIMESTAMPTZ, NULLABLE)
- `created_at` (TIMESTAMPTZ, NOT NULL)

### 8. `automation_logs`
Records real execution outcomes for workflows.
- `id` (INTEGER PK)
- `workflow_name` (VARCHAR(120), INDEXED)
- `trigger_event` (VARCHAR(80))
- `lead_id` (INTEGER FK -> `leads.id` ON DELETE CASCADE, INDEXED, NULLABLE)
- `status` (VARCHAR(20), INDEXED: `Success` | `Failed` | `Skipped`)
- `details`, `error_details` (TEXT, NULLABLE)
- `executed_at` (TIMESTAMPTZ, INDEXED, NOT NULL)
