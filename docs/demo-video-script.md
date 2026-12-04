# BizAssist AI — 5–7 Minute Demonstration Video Script & Screen-by-Screen Recording Guide

**Target Duration:** 6 minutes (360 seconds)  
**Resolution:** 1920×1080 (1080p) • Browser zoom 100% • Keep `.env` files, Render/Supabase dashboards, and passwords hidden.

---

## Pre-Recording Checklist

1. Wake up the Render Free-tier backend 30 seconds before recording by opening:
   - `https://bizassist-ai-backend-ohtx.onrender.com/api/health` (confirm `{"status":"ok","database":"connected","ai_configured":true}`)
2. Open 3 clean browser tabs in Chrome/Edge:
   - **Tab 1:** Live Public Website — `https://biz-assist-ai-ten.vercel.app`
   - **Tab 2:** Live Swagger API Docs — `https://bizassist-ai-backend-ohtx.onrender.com/docs`
   - **Tab 3:** Admin Login — `https://biz-assist-ai-ten.vercel.app/admin/login` (keep password ready off-screen or in a password manager; do not type secrets visibly if screen-recording keystrokes)
3. Open a 4th tab or IDE preview showing `docs/architecture.svg` (optional for Segment 1) and a terminal showing `pytest -v` (`11 passed`) for Segment 6.

---

## Segment 1: Project Introduction & Cloud Architecture (0:00 – 0:50)

- **Screen Action:**
  - Start on **Tab 1** (`https://biz-assist-ai-ten.vercel.app`).
  - Briefly switch to `docs/architecture.svg` for 10 seconds, then return to Tab 1.
- **Narration:**
  > "Hello, and welcome to the live demonstration of **BizAssist AI** — an Intelligent Business Assistant and Lead Automation Platform built for the Codenixia Round-1 AI, LLM, and Automation Internship Practical Assessment.  
  > The application is deployed end-to-end in the cloud: the React, TypeScript, and Tailwind CSS frontend is hosted on **Vercel**, the FastAPI backend and automation engine run on **Render**, data persists in **Supabase PostgreSQL**, and the conversational assistant is powered by the **Google Gemini API** via the official `google-genai` SDK.  
  > Please note that the seeded business shown here — *ApexTech Academy & Solutions* — is fictional demonstration data, and every business profile field and knowledge base entry can be edited live from the Admin Console."

---

## Segment 2: Dynamic Public Website & Form Validation (0:50 – 1:40)

- **Screen Action:**
  - Slowly scroll through **Tab 1**: Top Demo Banner -> Hero -> About -> Services -> Training Courses & Fees -> Platform Benefits -> FAQ Accordion (click one FAQ item to expand it) -> Contact & Enquiry Form (`#contact`).
  - Click **Submit Enquiry** once with empty fields to briefly show client-side validation, then highlight the form fields.
- **Narration:**
  > "All content on this public website — services, training tracks, INR pricing, office hours, and FAQs — is dynamically fetched from PostgreSQL through `/api/public/business-info` with zero hardcoded business text.  
  > At the bottom, visitors can submit enquiries directly through the website form, which enforces explicit contact consent and client-side as well as server-side Pydantic validation. Now let's test the live AI chatbot in the bottom-right corner."

---

## Segment 3: Live Gemini Chatbot, Context & Multilingual Support (1:40 – 3:05)

- **Screen Action:**
  - Scroll back up or click the floating **"Ask BizAssist AI"** button in the bottom-right corner.
  - Click suggested question: **"Tell me about Python training."** Wait for the live Gemini response.
  - Type follow-up: **"What is the course fee?"** (demonstrates conversation context).
  - Type Hinglish message: **"Mujhe Python course join karna hai."** (demonstrates Hinglish language adaptation + automatic inline lead form trigger).
- **Narration:**
  > "Opening the widget creates an isolated chat session backed by a UUID and a secret `session_token` stored in PostgreSQL.  
  > When I ask about Python training, the backend scores and retrieves only active `knowledge_base` rows, combines them with the last 10 messages of conversation history, and calls Google Gemini with a hardened system prompt and Pydantic JSON schema.  
  > Next, asking `'What is the course fee?'` uses conversation context to return the exact INR fee and installment options from our database without fabricating numbers.  
  > Notice that when I switch to Hinglish — `'Mujhe Python course join karna hai.'` — Gemini responds naturally in Hinglish, classifies the intent, and triggers the inline lead capture form. Crucially, the AI never creates a fake lead automatically; a lead is only saved when the visitor submits the form with explicit consent."

---

## Segment 4: Lead Capture & Atomic Automation Workflow (3:05 – 4:10)

- **Screen Action:**
  - Inside the chatbot inline form, enter synthetic test data (e.g., `Riya Kapoor`, `riya.kapoor.demo@example.com`, `+91 98111 22445`, check the explicit consent box), and click **Submit Enquiry**.
  - Point cursor at the returned **`LD-...` Reference ID** and **Follow-up Scheduled** timestamp.
  - Switch briefly to **Tab 2** (`https://bizassist-ai-backend-ohtx.onrender.com/docs`) to show the live OpenAPI/Swagger endpoints.
- **Narration:**
  > "Submitting the form sends a validated payload with `source: chatbot`, the verified chat session token, an explicit consent timestamp, and a client-generated `idempotency_key` to `POST /api/leads`.  
  > Inside one atomic PostgreSQL transaction, the backend saves the lead, schedules a 24-hour follow-up task, and writes a `Success` audit entry for *Lead Capture and Follow-up Automation*. Optional SMTP email alerts run in an isolated secondary step and log their honest status (`Success`, `Failed`, or `Skipped`) so email issues never risk losing a lead.  
  > Over here on Render, our FastAPI Swagger documentation is also live at `/docs`."

---

## Segment 5: Admin Dashboard, Analytics & Live Knowledge Update (4:10 – 5:50)

- **Screen Action:**
  - Switch to **Tab 3** (`https://biz-assist-ai-ten.vercel.app/admin/login`), sign in to the Admin Console.
  - Walk through each sidebar tab:
    1. **Overview (`/admin`):** Point out live KPI cards and Recharts charts (14-Day Lead Trend + Status Distribution).
    2. **Leads (`/admin/leads`):** Filter/search for the new lead -> click **Details** to show consent timestamp, linked follow-up task, and automation logs -> close modal -> change status from `New` to `Qualified` -> mention **Export CSV**.
    3. **Conversations (`/admin/conversations`):** Click the session -> show full transcript, AI intents, and linked lead badge.
    4. **Follow-up Tasks (`/admin/tasks`) & Automation Logs (`/admin/automation-logs`):** Show the 24-hour task and mark it completed; show the real audit logs.
    5. **Knowledge Base (`/admin/knowledge`):** Edit `Training Course Fees & Payment Plans` (e.g., change `INR 18,000` to `INR 19,500`), save -> return to **Tab 1**, reset chat, and ask **"What is the current fee for the Python Full-Stack Mastery course?"** -> show Gemini replying with **`INR 19,500`**.
- **Narration:**
  > "Inside the JWT-protected Admin Console, every metric and chart is driven by live PostgreSQL queries. We can inspect full lead details, review the exact AI conversation linked to the lead, mark follow-up tasks completed, export CSVs, and verify every automation execution in the audit log.  
  > Best of all, when I update the Python course fee in the Knowledge Base and immediately ask the chatbot again on the public site, Gemini answers with the updated fee in real time—no code changes or redeployment required."

---

## Segment 6: Testing, Security & Closing (5:50 – 6:20)

- **Screen Action:**
  - Show terminal with `pytest -v` (`11 passed`) and/or `docs/production-verification-report.md`, then end on the live Vercel homepage.
- **Narration:**
  > "To wrap up: all 11 backend tests pass, the frontend builds cleanly with TypeScript and Vite, API keys and JWT secrets remain strictly server-side, and the full stack is live across Vercel, Render, and Supabase PostgreSQL. Thank you for watching!"
