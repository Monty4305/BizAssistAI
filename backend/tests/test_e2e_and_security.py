from unittest.mock import patch

from app.schemas.chat import StructuredAIResponse
from app.security.rate_limit import rate_limiter
from app.services.email_service import EmailDispatchResult
from app.services.knowledge_service import retrieve_relevant_knowledge


def test_business_settings_update_and_csv_export(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}

    update_res = client.put(
        "/api/admin/settings",
        headers=headers,
        json={
            "business_name": "ApexTech Demo Updated",
            "operating_hours": "Mon-Fri 10:00 AM - 7:00 PM IST",
        },
    )
    assert update_res.status_code == 200
    assert update_res.json()["business_name"] == "ApexTech Demo Updated"

    pub_res = client.get("/api/public/business-info")
    assert pub_res.status_code == 200
    assert pub_res.json()["settings"]["business_name"] == "ApexTech Demo Updated"

    with patch(
        "app.services.automation_service.send_admin_lead_notification",
        return_value=EmailDispatchResult(status="Skipped", details="Test skip", error_details=None),
    ):
        lead_res = client.post(
            "/api/leads",
            json={
                "full_name": "Meera Kulkarni",
                "email": "meera@example.com",
                "mobile": "+91 98111 22334",
                "interested_service": "Data Analytics with Python & SQL Course",
                "consent_given": True,
                "source": "website",
            },
        )
    assert lead_res.status_code == 201

    csv_res = client.get("/api/admin/leads/export", headers=headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "Meera Kulkarni" in csv_res.text
    assert lead_res.json()["lead_reference"] in csv_res.text


def test_end_to_end_chat_lead_knowledge_update(client, test_db_session, admin_token):
    db, _ = test_db_session
    headers = {"Authorization": f"Bearer {admin_token}"}

    # 1. Start chat session
    sess = client.post("/api/chat/sessions", json={"visitor_language": "auto"}).json()

    # 2. Ask question and request callback
    mock_reply = StructuredAIResponse(
        reply="Sure! Please submit the callback form below for Python Full-Stack Mastery.",
        intent="callback_request",
        show_lead_form=True,
        suggested_service="Python Full-Stack & FastAPI Mastery Course",
        suggested_questions=["What are your course fees?"],
    )
    with patch("app.services.ai_service.call_gemini_assistant", return_value=mock_reply):
        chat_res = client.post(
            "/api/chat/message",
            json={
                "session_id": sess["session_id"],
                "session_token": sess["session_token"],
                "message": "I want to request a callback for Python training.",
            },
        )
    assert chat_res.status_code == 200
    assert chat_res.json()["show_lead_form"] is True

    # 3. Submit chatbot lead linked to session
    with patch(
        "app.services.automation_service.send_admin_lead_notification",
        return_value=EmailDispatchResult(status="Skipped", details="Test skip", error_details=None),
    ):
        lead_res = client.post(
            "/api/leads",
            json={
                "full_name": "Karan Mehta",
                "email": "karan@example.com",
                "mobile": "+91 99887 76655",
                "interested_service": "Python Full-Stack & FastAPI Mastery Course",
                "message": "Please call after 5 PM.",
                "consent_given": True,
                "source": "chatbot",
                "chat_session_id": sess["session_id"],
                "chat_session_token": sess["session_token"],
                "idempotency_key": "e2e-karan-001",
            },
        )
    assert lead_res.status_code == 201
    lead_id = lead_res.json()["lead_id"]

    # 4. Admin verifies overview, lead, automation log, and task
    overview = client.get("/api/admin/dashboard/overview", headers=headers).json()
    assert overview["total_leads"] == 1
    assert overview["pending_follow_up_tasks"] == 1
    assert overview["successful_automations"] == 1

    detail = client.get(f"/api/admin/leads/{lead_id}", headers=headers).json()
    assert detail["source"] == "chatbot"
    assert detail["chat_session_id"] == sess["session_id"]
    assert len(detail["automation_logs"]) == 2

    # 5. Admin edits knowledge base entry and verify retrieval immediately reflects it
    kb_list = client.get("/api/admin/knowledge", headers=headers).json()
    pricing_entry = [k for k in kb_list if k["category"] == "pricing"][0]
    patch_res = client.patch(
        f"/api/admin/knowledge/{pricing_entry['id']}",
        headers=headers,
        json={"content": "Updated Fee Schedule: Python Mastery is now INR 16,500 with scholarship."},
    )
    assert patch_res.status_code == 200

    db.expire_all()
    retrieved = retrieve_relevant_knowledge(db, "Python course fee schedule", limit=5)
    assert any("INR 16,500" in item.content for item in retrieved)


def test_rate_limiting_on_login(client):
    rate_limiter.reset()
    # Default login limit is 10 per minute; 11th request should trigger 429
    for _ in range(10):
        res = client.post(
            "/api/auth/login",
            json={"email": "wrong@example.com", "password": "wrong"},
        )
        assert res.status_code == 401

    limited = client.post(
        "/api/auth/login",
        json={"email": "wrong@example.com", "password": "wrong"},
    )
    assert limited.status_code == 429
    rate_limiter.reset()
