# BizAssist AI — 5–7 Minute Demonstration Video Script & Recording Guide

**Target Duration:** 6 minutes (360 seconds)  
**Resolution:** 1920×1080 (1080p) • Browser zoom 100% • Keep sensitive `.env` files hidden.

---

## Pre-Recording Checklist
- Backend running (`uvicorn app.main:app --reload`) with valid `GEMINI_API_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
- Frontend running (`npm run dev` or live Vercel URL).
- Open tabs ready:
  1. Public Website (`http://localhost:5173` or live URL)
  2. Swagger API Docs (`/docs`)
  3. Admin Dashboard (`/admin/login`)

---

## Segment 1: Project Introduction & Architecture (0:00 – 0:50)
- **Visual:** Show the Public Website landing page + briefly switch to `docs/architecture.svg`.
- **Narration:**
  > "Hello, I'm presenting **BizAssist AI** — an Intelligent Business Assistant and Lead Automation Platform built for the Codenixia Round-1 AI / LLM / Automation Internship Practical Assessment.  
  > The stack uses **React, Vite, and Tailwind CSS** on the frontend, **FastAPI, SQLAlchemy, and Alembic** on the backend, **PostgreSQL (Supabase)** for persistence, and the **Google Gemini API** via the official `google-genai` SDK.  
  > Note that the seeded business shown here — *ApexTech Academy & Solutions* — is fictional demonstration data, and all business settings and knowledge entries are dynamically editable."

---

## Segment 2: Public Website & Live Knowledge-Driven UI (0:50 – 1:40)
- **Visual:** Scroll through Hero, About, Services, Courses & Fees, Benefits, FAQ accordion, and Contact Form.
- **Narration:**
  > "Every section on the public site — from services and course fees to operating hours and FAQs — is fetched dynamically from the `/api/public/business-info` endpoint rather than hardcoded in React.  
  > Let's open the floating AI chatbot widget in the bottom-right corner."

---

## Segment 3: Real Gemini AI Chatbot, Multilingual Support & Intent Detection (1:40 – 3:05)
- **Visual:** Click **"Ask BizAssist AI"**. Click suggested question `"Tell me about Python training."` Show typing indicator and structured Gemini reply. Next, type a Hinglish question: `"Python course ki fees kya hai aur batch timings batao?"` Then type `"I want to request a callback."`
- **Narration:**
  > "When the chat opens, the backend creates an isolated session with a UUID and secret `session_token`.  
  > Asking about Python training retrieves relevant active entries from our `knowledge_base` table and passes them with the last 10 messages to Gemini using a hardened system prompt and Pydantic structured JSON output (`reply`, `intent`, `show_lead_form`, `suggested_service`).  
  > Notice it also responds naturally in Hinglish when asked in Hinglish, without inventing prices.  
  > When I request a callback, the AI detects `callback_request` intent and opens the inline lead form — importantly, it never auto-creates a lead without explicit user submission and consent."

---

## Segment 4: Lead Capture & Automation Workflow Engine (3:05 – 4:10)
- **Visual:** Fill out the inline chatbot lead form (Name, Email, Mobile, Service, Consent checkbox) -> Click **Submit Enquiry** -> Show `LD-...` reference and 24-hour follow-up timestamp.
- **Narration:**
  > "Once I check explicit consent and submit, `POST /api/leads` runs an atomic database transaction:  
  > 1. It validates inputs and checks the idempotency key to prevent duplicate submissions.  
  > 2. It saves the lead with `source: chatbot` and consent timestamp.  
  > 3. It automatically creates a follow-up task due 24 hours later.  
  > 4. It records a `Success` log for *Lead Capture and Follow-up Automation*, and optionally dispatches an SMTP admin email whose actual outcome (`Success`, `Failed`, or `Skipped`) is logged separately so email failures never lose a lead."

---

## Segment 5: Admin Dashboard, Analytics & Real-Time Knowledge Update (4:10 – 5:45)
- **Visual:** Navigate to `/admin/login` -> Sign in -> Walk through:
  1. **Overview**: Real DB counts, Recharts trend & status charts, recent enquiries.
  2. **Leads**: Filter, inspect lead details modal, change status from `New` to `Qualified`, show CSV export button.
  3. **Conversations**: Click the chat session -> show full transcript + linked lead badge.
  4. **Follow-up Tasks & Automation Logs**: Show the 24-hour task and mark it completed; show the real automation logs.
  5. **Knowledge Base**: Edit the `Training Course Fees` entry (e.g., update a demo detail), save -> return to public chat and ask again to prove the chatbot immediately uses the updated database knowledge.
- **Narration:**
  > "Inside the JWT-protected Admin Console, all metrics come straight from SQL queries — zero fake leads or logs. We can inspect the exact conversation linked to our new lead, manage follow-up tasks, export CSVs, and edit the knowledge base live. As you can see, updating a knowledge entry immediately updates the AI assistant's answers with zero code changes."

---

## Segment 6: Closing & Deployment Readiness (5:45 – 6:15)
- **Visual:** Briefly show `render.yaml`, `frontend/vercel.json`, and terminal running `pytest -v` (`8 passed`).
- **Narration:**
  > "All core backend flows are covered by automated pytest tests, the frontend compiles cleanly with TypeScript and Vite, and the repository is ready for Vercel, Render, and Supabase deployment. Thank you for watching!"
