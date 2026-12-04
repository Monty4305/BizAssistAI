from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.admin import Admin
from app.models.business_settings import BusinessSettings
from app.models.knowledge import KnowledgeBaseEntry
from app.security.auth import hash_password


DEFAULT_BUSINESS_SETTINGS = {
    "business_name": "ApexTech Academy & Solutions",
    "tagline": "Applied Software Engineering, AI Training & Business Automation",
    "business_description": (
        "ApexTech Academy & Solutions is a fictional IT training institute and software services "
        "company created as demonstration data for BizAssist AI. We deliver career-focused Python, "
        "Full-Stack, and Applied AI training alongside custom web and automation engineering."
    ),
    "business_email": "hello@apextech-demo.example.com",
    "business_phone": "+91 98000 12345",
    "address": "Suite 402, TechPark Innovation Center, Bengaluru, Karnataka 560001 (Demo Address)",
    "operating_hours": "Monday to Saturday, 9:30 AM – 6:30 PM IST (Closed Sundays)",
    "chatbot_welcome_message": (
        "Welcome to ApexTech Academy & Solutions! Ask me about our IT training courses, "
        "software development services, fees, batch timings, or request a callback in English, Hindi, or Hinglish."
    ),
    "demo_notice": (
        "Demonstration Data Notice: ApexTech Academy & Solutions is a fictional demonstration business "
        "seeded for the BizAssist AI platform and does not represent official Codenixia information."
    ),
}


DEFAULT_KNOWLEDGE_ENTRIES = [
    {
        "title": "About ApexTech Academy & Solutions (Demo Company)",
        "category": "company_info",
        "content": (
            "ApexTech Academy & Solutions (fictional demonstration business) combines industry-aligned "
            "IT training programs with custom software and AI automation consulting. Over 1,200+ demo "
            "learners trained across Python, React, and Applied AI tracks, plus custom MVP and workflow "
            "automation delivery for growing startups and SMEs."
        ),
        "tags": "about, company, overview, demonstration, apextech",
        "display_order": 1,
    },
    {
        "title": "Custom Web & API Engineering Service",
        "category": "services",
        "content": (
            "We design and build production web applications using React, TypeScript, Tailwind CSS, "
            "FastAPI, and PostgreSQL. Deliverables include REST APIs, role-based dashboards, payment/CRM "
            "integrations, automated testing, and cloud deployment on Render, Vercel, or AWS."
        ),
        "tags": "web development, api, fastapi, react, software services",
        "display_order": 2,
    },
    {
        "title": "AI Chatbot & Business Workflow Automation Service",
        "category": "services",
        "content": (
            "We build custom LLM assistants powered by Google Gemini API integrated with business "
            "knowledge bases, lead capture workflows, CRM follow-up reminders, and email/webhook alerts "
            "to reduce manual support overhead and capture qualified customer enquiries 24/7."
        ),
        "tags": "ai chatbot, automation, gemini, lead capture, workflow",
        "display_order": 3,
    },
    {
        "title": "Cloud Migration & DevOps Consulting",
        "category": "services",
        "content": (
            "End-to-end cloud setup including CI/CD pipelines with GitHub Actions, Docker containerization, "
            "managed PostgreSQL setup on Supabase/RDS, observability, and zero-downtime deployment workflows."
        ),
        "tags": "cloud, devops, docker, ci/cd, deployment",
        "display_order": 4,
    },
    {
        "title": "Python Full-Stack & FastAPI Mastery Course",
        "category": "courses",
        "content": (
            "Duration: 12 weeks (Live Online & Hybrid). Covers Python 3.11+, FastAPI, SQLAlchemy, "
            "Alembic migrations, PostgreSQL, JWT authentication, React + Tailwind CSS, automated pytest "
            "testing, and 2 capstone production deployments. Ideal for students and working developers."
        ),
        "tags": "python, training, fastapi, full-stack, course, syllabus",
        "display_order": 5,
    },
    {
        "title": "Applied AI & LLM Engineering Bootcamp",
        "category": "courses",
        "content": (
            "Duration: 8 weeks (Weekend & Weekday Batches). Covers prompt engineering, structured JSON "
            "outputs, Google Gemini API SDK, retrieval-augmented generation (RAG) fundamentals, AI safety "
            "guardrails, tool calling, and building production AI assistants."
        ),
        "tags": "ai, llm, gemini, bootcamp, course, prompt engineering",
        "display_order": 6,
    },
    {
        "title": "React & Modern Frontend Engineering Course",
        "category": "courses",
        "content": (
            "Duration: 8 weeks. Covers modern JavaScript/TypeScript, React hooks, React Router, "
            "Tailwind CSS responsive design, state management, API integration with Axios, and "
            "dashboard data visualization."
        ),
        "tags": "react, frontend, tailwind, typescript, course",
        "display_order": 7,
    },
    {
        "title": "Data Analytics with Python & SQL Course",
        "category": "courses",
        "content": (
            "Duration: 10 weeks. Covers SQL querying, PostgreSQL analytics, Python pandas, data cleaning, "
            "exploratory analysis, KPI dashboarding, and business reporting projects."
        ),
        "tags": "data analytics, python, sql, course",
        "display_order": 8,
    },
    {
        "title": "Training Course Fees & Payment Plans",
        "category": "pricing",
        "content": (
            "Demonstration Course Fees: Python Full-Stack & FastAPI Mastery is INR 18,000; Applied AI & "
            "LLM Engineering Bootcamp is INR 15,000; React & Modern Frontend Engineering is INR 12,000; "
            "Data Analytics with Python & SQL is INR 14,000. 2-part no-cost installment plans and a 10% "
            "early-bird or student discount are available. Custom software projects start at INR 45,000 "
            "depending on scope."
        ),
        "tags": "fees, price, pricing, cost, installment, discount",
        "display_order": 9,
    },
    {
        "title": "Operating Hours & Batch Schedules",
        "category": "business_hours",
        "content": (
            "Admissions & Consulting Office Hours: Monday to Saturday, 9:30 AM – 6:30 PM IST (Closed Sundays "
            "and public holidays). Weekday morning/evening training batches run 7:30 AM – 9:00 AM IST and "
            "7:30 PM – 9:00 PM IST; weekend batches run Saturday & Sunday 10:00 AM – 1:00 PM IST."
        ),
        "tags": "hours, timings, schedule, batch, open",
        "display_order": 10,
    },
    {
        "title": "FAQ: Do courses include live projects and career support?",
        "category": "faqs",
        "content": (
            "Yes. Every training track includes weekly code reviews, GitHub portfolio projects, mock "
            "technical interviews, resume workshops, and placement readiness mentoring. Recordings are "
            "provided for every live session."
        ),
        "tags": "faq, placement, projects, career, recordings",
        "display_order": 11,
    },
    {
        "title": "FAQ: Can beginners join Python or AI training?",
        "category": "faqs",
        "content": (
            "Python Full-Stack Mastery and Data Analytics start from programming fundamentals, so "
            "motivated beginners are welcome. The Applied AI & LLM Bootcamp recommends basic Python "
            "familiarity (variables, functions, HTTP APIs)."
        ),
        "tags": "faq, beginners, prerequisites, python, eligibility",
        "display_order": 12,
    },
    {
        "title": "Contact Details & Callback Requests",
        "category": "contact_info",
        "content": (
            "Email: hello@apextech-demo.example.com | Phone: +91 98000 12345 | Address: Suite 402, "
            "TechPark Innovation Center, Bengaluru 560001 (Demo Address). Visitors can submit the enquiry "
            "form on the website or directly inside this chat to request a 24-hour counselor callback."
        ),
        "tags": "contact, phone, email, address, callback, reach",
        "display_order": 13,
    },
    {
        "title": "Enrollment, Refund & Data Privacy Policy",
        "category": "policies",
        "content": (
            "Free demo session available before enrollment. Full refund is available within 7 calendar days "
            "of batch start if fewer than 2 classes have been attended. Contact details submitted via lead "
            "forms are collected strictly with explicit consent for enquiry follow-up only."
        ),
        "tags": "policy, refund, privacy, consent, demo class",
        "display_order": 14,
    },
]


def ensure_seed_data(db: Session) -> dict:
    """Seed demonstration business settings, knowledge base entries, and configured initial admin.

    Never inserts fake leads, fake conversations, or fake automation records.
    """
    settings = get_settings()
    summary = {"settings_created": False, "knowledge_created": 0, "admin_created": False}

    existing_settings = db.query(BusinessSettings).first()
    if not existing_settings:
        db.add(BusinessSettings(**DEFAULT_BUSINESS_SETTINGS))
        summary["settings_created"] = True

    existing_kb_count = db.query(KnowledgeBaseEntry).count()
    if existing_kb_count == 0:
        for entry in DEFAULT_KNOWLEDGE_ENTRIES:
            db.add(KnowledgeBaseEntry(**entry, is_active=True))
            summary["knowledge_created"] += 1

    admin_email = (settings.ADMIN_EMAIL or "").strip().lower()
    admin_password = (settings.ADMIN_PASSWORD or "").strip()
    if admin_email and admin_password:
        existing_admin = db.query(Admin).filter(Admin.email == admin_email).first()
        if not existing_admin:
            db.add(
                Admin(
                    email=admin_email,
                    password_hash=hash_password(admin_password),
                    full_name="System Administrator",
                    is_active=True,
                )
            )
            summary["admin_created"] = True

    db.commit()
    return summary
