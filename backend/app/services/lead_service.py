from datetime import datetime, timedelta, timezone
import uuid
from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.base_utils import utcnow
from app.models.chat import ChatSession
from app.models.lead import Lead
from app.schemas.lead import LeadCreateRequest, LeadSubmissionResponse
from app.security.sanitize import sanitize_plain_text
from app.services.automation_service import (
    run_primary_lead_automation,
    run_secondary_email_automation,
)


def _generate_lead_reference() -> str:
    date_part = datetime.now(timezone.utc).strftime("%Y%m%d")
    random_part = uuid.uuid4().hex[:6].upper()
    return f"LD-{date_part}-{random_part}"


def create_lead_with_automation(db: Session, payload: LeadCreateRequest) -> LeadSubmissionResponse:
    """Validate, deduplicate, save lead + follow-up task + primary log atomically, then dispatch email."""
    clean_idempotency = (
        sanitize_plain_text(payload.idempotency_key, max_length=100)
        if payload.idempotency_key
        else None
    )

    if clean_idempotency:
        existing = db.query(Lead).filter(Lead.idempotency_key == clean_idempotency).first()
        if existing:
            due_at = (
                existing.follow_up_task.due_at
                if existing.follow_up_task
                else existing.created_at + timedelta(hours=24)
            )
            return LeadSubmissionResponse(
                lead_id=existing.id,
                lead_reference=existing.lead_reference,
                status=existing.status,
                follow_up_due_at=due_at,
                duplicate_prevented=True,
                message="Your enquiry has already been recorded. Our team will follow up with you shortly.",
            )

    clean_email = payload.email.strip().lower()
    clean_service = sanitize_plain_text(payload.interested_service, max_length=150)
    clean_name = sanitize_plain_text(payload.full_name, max_length=120)
    clean_mobile = sanitize_plain_text(payload.mobile, max_length=20)
    clean_message = sanitize_plain_text(payload.message, max_length=1500) if payload.message else None

    # Secondary accidental double-click protection within a 2-minute window for identical email + service
    recent_cutoff = utcnow() - timedelta(minutes=2)
    recent_duplicate = (
        db.query(Lead)
        .filter(
            Lead.email == clean_email,
            Lead.interested_service == clean_service,
            Lead.created_at >= recent_cutoff,
        )
        .order_by(Lead.created_at.desc())
        .first()
    )
    if recent_duplicate:
        due_at = (
            recent_duplicate.follow_up_task.due_at
            if recent_duplicate.follow_up_task
            else recent_duplicate.created_at + timedelta(hours=24)
        )
        return LeadSubmissionResponse(
            lead_id=recent_duplicate.id,
            lead_reference=recent_duplicate.lead_reference,
            status=recent_duplicate.status,
            follow_up_due_at=due_at,
            duplicate_prevented=True,
            message="Duplicate submission prevented. Your enquiry is already registered.",
        )

    verified_session_id = None
    if payload.chat_session_id:
        if not payload.chat_session_token:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Chat session token is required when linking a chat session.",
            )
        session = (
            db.query(ChatSession)
            .filter(
                ChatSession.id == payload.chat_session_id,
                ChatSession.session_token == payload.chat_session_token,
            )
            .first()
        )
        if not session:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid chat session reference.",
            )
        verified_session_id = session.id

    now = utcnow()
    lead = Lead(
        lead_reference=_generate_lead_reference(),
        full_name=clean_name,
        email=clean_email,
        mobile=clean_mobile,
        interested_service=clean_service,
        message=clean_message,
        consent_given=True,
        consent_timestamp=now,
        source=payload.source,
        chat_session_id=verified_session_id,
        status="New",
        idempotency_key=clean_idempotency,
        created_at=now,
        updated_at=now,
    )

    try:
        db.add(lead)
        db.flush()
        task = run_primary_lead_automation(db, lead)
        db.commit()
        db.refresh(lead)
        db.refresh(task)
    except IntegrityError as exc:
        db.rollback()
        if clean_idempotency:
            existing = db.query(Lead).filter(Lead.idempotency_key == clean_idempotency).first()
            if existing:
                due_at = (
                    existing.follow_up_task.due_at
                    if existing.follow_up_task
                    else existing.created_at + timedelta(hours=24)
                )
                return LeadSubmissionResponse(
                    lead_id=existing.id,
                    lead_reference=existing.lead_reference,
                    status=existing.status,
                    follow_up_due_at=due_at,
                    duplicate_prevented=True,
                    message="Your enquiry has already been recorded.",
                )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not save enquiry due to a conflict. Please try again.",
        ) from exc

    # Secondary optional email notification never rolls back the already-committed lead
    run_secondary_email_automation(db, lead)

    return LeadSubmissionResponse(
        lead_id=lead.id,
        lead_reference=lead.lead_reference,
        status=lead.status,
        follow_up_due_at=task.due_at,
        duplicate_prevented=False,
        message=f"Thank you, {lead.full_name}! Your enquiry ({lead.lead_reference}) has been submitted and a 24-hour follow-up has been scheduled.",
    )
