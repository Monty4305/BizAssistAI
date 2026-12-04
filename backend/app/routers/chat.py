import secrets
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.base_utils import utcnow
from app.models.business_settings import BusinessSettings
from app.models.chat import ChatSession
from app.schemas.chat import (
    ChatConversationResponse,
    ChatHistoryResponse,
    ChatMessageOut,
    ChatMessageRequest,
    ChatSessionCreateRequest,
    ChatSessionCreateResponse,
    DEFAULT_SUGGESTED_QUESTIONS,
)
from app.security.rate_limit import get_client_ip, rate_limiter
from app.services.ai_service import process_chat_message
from app.services.seed_service import ensure_seed_data

router = APIRouter(prefix="/api/chat", tags=["AI Chatbot"])


@router.post("/sessions", response_model=ChatSessionCreateResponse, status_code=status.HTTP_201_CREATED)
def create_chat_session(
    payload: Optional[ChatSessionCreateRequest] = None,
    db: Session = Depends(get_db),
):
    business_settings = db.query(BusinessSettings).first()
    if not business_settings:
        ensure_seed_data(db)
        business_settings = db.query(BusinessSettings).first()

    session_id = str(uuid.uuid4())
    session_token = secrets.token_urlsafe(32)
    now = utcnow()
    session = ChatSession(
        id=session_id,
        session_token=session_token,
        visitor_language=(payload.visitor_language if payload and payload.visitor_language else "auto"),
        started_at=now,
        last_activity_at=now,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    welcome = (
        business_settings.chatbot_welcome_message
        if business_settings
        else "Hello! How can I help you today?"
    )

    return ChatSessionCreateResponse(
        session_id=session.id,
        session_token=session.session_token,
        welcome_message=welcome,
        suggested_questions=DEFAULT_SUGGESTED_QUESTIONS,
        started_at=session.started_at,
    )


@router.get("/sessions/{session_id}/messages", response_model=ChatHistoryResponse)
def get_session_messages(
    session_id: str,
    x_session_token: Optional[str] = Header(default=None, alias="X-Session-Token"),
    session_token: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    token = x_session_token or session_token
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session token is required to access chat history.",
        )

    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found.")
    if not secrets.compare_digest(session.session_token, token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to access this chat session.",
        )

    return ChatHistoryResponse(
        session_id=session.id,
        started_at=session.started_at,
        last_activity_at=session.last_activity_at,
        messages=[ChatMessageOut.model_validate(m) for m in session.messages],
    )


@router.post("/message", response_model=ChatConversationResponse)
def send_chat_message(
    payload: ChatMessageRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    settings = get_settings()
    client_ip = get_client_ip(request)
    rate_limiter.check(f"chat:{client_ip}", max_requests=settings.RATE_LIMIT_CHAT_PER_MINUTE, window_seconds=60)

    session = db.query(ChatSession).filter(ChatSession.id == payload.session_id).first()
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found.")
    if not secrets.compare_digest(session.session_token, payload.session_token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid chat session token.",
        )

    assistant_msg, ai_result = process_chat_message(db, session, payload.message)
    return ChatConversationResponse(
        session_id=session.id,
        reply=ai_result.reply,
        intent=ai_result.intent,
        show_lead_form=ai_result.show_lead_form,
        suggested_service=ai_result.suggested_service,
        suggested_questions=ai_result.suggested_questions,
        created_at=assistant_msg.created_at,
    )
