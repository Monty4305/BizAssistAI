import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.models.chat import ChatMessage, ChatSession
from app.schemas.dashboard import (
    AdminConversationDetail,
    AdminConversationSummary,
    PaginatedConversationsResponse,
)
from app.schemas.lead import LeadOut
from app.security.auth import get_current_admin

router = APIRouter(prefix="/api/admin/conversations", tags=["Admin Conversations"])


@router.get("", response_model=PaginatedConversationsResponse)
def list_conversations(
    q: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = db.query(ChatSession)
    if q:
        term = f"%{q.strip()}%"
        matching_session_ids = (
            db.query(ChatMessage.session_id)
            .filter(ChatMessage.content.ilike(term))
            .distinct()
        )
        query = query.filter(
            (ChatSession.id.ilike(term)) | (ChatSession.id.in_(matching_session_ids))
        )

    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    sessions = (
        query.order_by(ChatSession.last_activity_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    items = []
    for s in sessions:
        msg_count = len(s.messages)
        last_msg = s.messages[-1].content if s.messages else None
        preview = (last_msg[:110] + "...") if last_msg and len(last_msg) > 110 else last_msg
        linked_lead = s.leads[0] if s.leads else None
        items.append(
            AdminConversationSummary(
                session_id=s.id,
                visitor_language=s.visitor_language,
                message_count=msg_count,
                last_message_preview=preview,
                started_at=s.started_at,
                last_activity_at=s.last_activity_at,
                linked_lead_reference=linked_lead.lead_reference if linked_lead else None,
                linked_lead_name=linked_lead.full_name if linked_lead else None,
            )
        )

    return PaginatedConversationsResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{session_id}", response_model=AdminConversationDetail)
def get_conversation_detail(
    session_id: str,
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")

    messages = [
        {
            "id": msg.id,
            "role": msg.role,
            "content": msg.content,
            "intent": msg.intent,
            "show_lead_form": msg.show_lead_form,
            "suggested_service": msg.suggested_service,
            "created_at": msg.created_at,
        }
        for msg in session.messages
    ]
    linked_leads = [LeadOut.model_validate(lead) for lead in session.leads]

    return AdminConversationDetail(
        session_id=session.id,
        visitor_language=session.visitor_language,
        started_at=session.started_at,
        last_activity_at=session.last_activity_at,
        messages=messages,
        linked_leads=linked_leads,
    )
