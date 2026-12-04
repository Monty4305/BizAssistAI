from datetime import timedelta
import os
from unittest.mock import MagicMock, patch

from fastapi import HTTPException
from google.genai import errors as genai_errors

from app.config import get_settings
from app.models.automation import AutomationLog, FollowUpTask
from app.models.lead import Lead
from app.schemas.chat import StructuredAIResponse
from app.services.ai_service import _normalize_structured_response, call_gemini_assistant
from app.services.email_service import EmailDispatchResult


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"
    assert data["ai_configured"] is True
    assert data["ai_model"] == "gemini-2.5-flash"


def test_admin_login_and_unauthorized_access(client):
    # Unauthenticated request must fail
    unauth = client.get("/api/admin/dashboard/overview")
    assert unauth.status_code == 401

    # Wrong password must fail
    bad_login = client.post(
        "/api/auth/login",
        json={"email": os.environ["ADMIN_EMAIL"], "password": "wrong-password"},
    )
    assert bad_login.status_code == 401

    # Valid login succeeds
    good_login = client.post(
        "/api/auth/login",
        json={"email": os.environ["ADMIN_EMAIL"], "password": os.environ["ADMIN_PASSWORD"]},
    )
    assert good_login.status_code == 200
    token = good_login.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == os.environ["ADMIN_EMAIL"]

    # Overview has zero fake leads initially
    overview = client.get(
        "/api/admin/dashboard/overview",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert overview.status_code == 200
    assert overview.json()["total_leads"] == 0
    assert overview.json()["successful_automations"] == 0


def test_lead_submission_consent_validation_and_invalid_data(client):
    # Missing consent must be rejected
    no_consent = client.post(
        "/api/leads",
        json={
            "full_name": "Aarav Sharma",
            "email": "aarav@example.com",
            "mobile": "+91 9876543210",
            "interested_service": "Python Full-Stack & FastAPI Mastery",
            "consent_given": False,
        },
    )
    assert no_consent.status_code == 422

    # Invalid email & short phone must be rejected
    bad_data = client.post(
        "/api/leads",
        json={
            "full_name": "A",
            "email": "not-an-email",
            "mobile": "123",
            "interested_service": "AI",
            "consent_given": True,
        },
    )
    assert bad_data.status_code == 422


def test_lead_submission_creates_task_and_logs_atomically(client, test_db_session, admin_token):
    db, _ = test_db_session
    payload = {
        "full_name": "Priya Nair",
        "email": "priya.nair@example.com",
        "mobile": "+91 9876501234",
        "interested_service": "Applied AI & LLM Engineering Bootcamp",
        "message": "Looking for weekend batch details.",
        "consent_given": True,
        "source": "website",
        "idempotency_key": "idem-priya-001",
    }

    with patch(
        "app.services.automation_service.send_admin_lead_notification",
        return_value=EmailDispatchResult(
            status="Skipped",
            details="SMTP not configured in test.",
            error_details=None,
        ),
    ):
        res = client.post("/api/leads", json=payload)

    assert res.status_code == 201
    data = res.json()
    assert data["status"] == "New"
    assert data["duplicate_prevented"] is False
    assert data["lead_reference"].startswith("LD-")

    db.expire_all()
    lead = db.query(Lead).filter(Lead.id == data["lead_id"]).first()
    assert lead is not None
    assert lead.consent_given is True

    task = db.query(FollowUpTask).filter(FollowUpTask.lead_id == lead.id).first()
    assert task is not None
    assert task.status == "Pending"
    delta = task.due_at.replace(tzinfo=None) - lead.created_at.replace(tzinfo=None)
    assert abs(delta - timedelta(hours=24)) < timedelta(seconds=5)

    logs = db.query(AutomationLog).filter(AutomationLog.lead_id == lead.id).all()
    assert len(logs) == 2
    primary = [l for l in logs if l.workflow_name == "Lead Capture and Follow-up Automation"][0]
    assert primary.status == "Success"

    # Duplicate submission with same idempotency_key must not create a second lead or task
    dup_res = client.post("/api/leads", json=payload)
    assert dup_res.status_code == 200
    assert dup_res.json()["duplicate_prevented"] is True
    assert dup_res.json()["lead_id"] == lead.id
    assert db.query(Lead).count() == 1
    assert db.query(FollowUpTask).count() == 1

    # Admin updates lead status
    status_res = client.patch(
        f"/api/admin/leads/{lead.id}/status",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"status": "Qualified"},
    )
    assert status_res.status_code == 200
    assert status_res.json()["status"] == "Qualified"

    # Admin marks follow-up task completed
    complete_res = client.patch(
        f"/api/admin/tasks/{task.id}/complete",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert complete_res.status_code == 200
    assert complete_res.json()["status"] == "Completed"


def test_email_failure_does_not_lose_lead(client, test_db_session):
    db, _ = test_db_session
    with patch(
        "app.services.automation_service.send_admin_lead_notification",
        return_value=EmailDispatchResult(
            status="Failed",
            details="SMTP delivery attempt failed.",
            error_details="Connection refused",
        ),
    ):
        res = client.post(
            "/api/leads",
            json={
                "full_name": "Rohan Verma",
                "email": "rohan@example.com",
                "mobile": "+91 9123456789",
                "interested_service": "Custom Web & API Engineering",
                "consent_given": True,
                "source": "website",
            },
        )
    assert res.status_code == 201
    lead_id = res.json()["lead_id"]
    db.expire_all()
    assert db.query(Lead).filter(Lead.id == lead_id).first() is not None
    email_log = (
        db.query(AutomationLog)
        .filter(AutomationLog.lead_id == lead_id, AutomationLog.workflow_name == "Admin Email Notification")
        .first()
    )
    assert email_log is not None
    assert email_log.status == "Failed"
    assert email_log.error_details == "Connection refused"


def test_knowledge_base_crud(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    create_res = client.post(
        "/api/admin/knowledge",
        headers=headers,
        json={
            "title": "Cloud Bootcamp Weekend Track",
            "category": "courses",
            "content": "6-week hands-on Kubernetes and AWS deployment track.",
            "tags": "cloud, aws, kubernetes",
            "is_active": True,
            "display_order": 50,
        },
    )
    assert create_res.status_code == 201
    entry_id = create_res.json()["id"]

    # Update and deactivate
    patch_res = client.patch(
        f"/api/admin/knowledge/{entry_id}",
        headers=headers,
        json={"is_active": False, "title": "Cloud Bootcamp Weekend Track (Updated)"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["is_active"] is False

    # Deactivated entry should not appear in public business-info
    public_res = client.get("/api/public/business-info")
    assert public_res.status_code == 200
    public_ids = [k["id"] for k in public_res.json()["knowledge"]]
    assert entry_id not in public_ids

    # Delete
    del_res = client.delete(f"/api/admin/knowledge/{entry_id}", headers=headers)
    assert del_res.status_code == 204


def test_chat_session_isolation_and_ai_flow(client, admin_token):
    s1 = client.post("/api/chat/sessions", json={"visitor_language": "auto"}).json()
    s2 = client.post("/api/chat/sessions", json={"visitor_language": "auto"}).json()

    # Accessing s1 history without token or with s2's token must be denied
    no_token = client.get(f"/api/chat/sessions/{s1['session_id']}/messages")
    assert no_token.status_code == 401

    wrong_token = client.get(
        f"/api/chat/sessions/{s1['session_id']}/messages",
        headers={"X-Session-Token": s2["session_token"]},
    )
    assert wrong_token.status_code == 403

    mock_ai = StructuredAIResponse(
        reply="We offer Python Full-Stack Mastery (12 weeks, INR 18,000). Would you like a callback?",
        intent="course_enquiry",
        show_lead_form=True,
        suggested_service="Python Full-Stack & FastAPI Mastery Course",
        suggested_questions=["What are the batch timings?", "I want to request a callback."],
    )
    with patch("app.services.ai_service.call_gemini_assistant", return_value=mock_ai):
        msg_res = client.post(
            "/api/chat/message",
            json={
                "session_id": s1["session_id"],
                "session_token": s1["session_token"],
                "message": "Tell me about Python training.",
            },
        )
    assert msg_res.status_code == 200
    body = msg_res.json()
    assert body["intent"] == "course_enquiry"
    assert body["show_lead_form"] is True

    # Correct session token reads history
    hist_res = client.get(
        f"/api/chat/sessions/{s1['session_id']}/messages",
        headers={"X-Session-Token": s1["session_token"]},
    )
    assert hist_res.status_code == 200
    assert len(hist_res.json()["messages"]) == 2

    # Admin can inspect conversations
    admin_conv = client.get(
        f"/api/admin/conversations/{s1['session_id']}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_conv.status_code == 200
    assert len(admin_conv.json()["messages"]) == 2


def test_ai_schema_validation_and_error_handling(client):
    # Invalid intent is normalized safely to unknown
    normalized = _normalize_structured_response(
        {
            "reply": "Hello there!",
            "intent": "not_a_valid_intent",
            "show_lead_form": False,
            "suggested_service": None,
            "suggested_questions": ["Ask about fees"],
        }
    )
    assert normalized.intent == "unknown"

    # Missing GEMINI_API_KEY raises explicit 503 configuration error (never silent fallback)
    old_key = os.environ.get("GEMINI_API_KEY", "")
    try:
        os.environ["GEMINI_API_KEY"] = ""
        get_settings.cache_clear()
        try:
            call_gemini_assistant("system", [], "hello")
            assert False, "Expected HTTPException for missing GEMINI_API_KEY"
        except HTTPException as exc:
            assert exc.status_code == 503
            assert exc.detail["code"] == "AI_NOT_CONFIGURED"
    finally:
        os.environ["GEMINI_API_KEY"] = old_key
        get_settings.cache_clear()

    # Quota error from Gemini raises 429
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = genai_errors.APIError(
        429, {"error": {"message": "RESOURCE_EXHAUSTED"}}
    )
    with patch("app.services.ai_service.genai.Client", return_value=mock_client):
        try:
            call_gemini_assistant("system", [], "hello")
            assert False, "Expected HTTPException for quota error"
        except HTTPException as exc:
            assert exc.status_code == 429
            assert exc.detail["code"] == "AI_QUOTA_EXCEEDED"
