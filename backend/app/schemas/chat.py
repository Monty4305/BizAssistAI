from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


IntentType = Literal[
    "general_enquiry",
    "service_enquiry",
    "course_enquiry",
    "pricing_enquiry",
    "callback_request",
    "purchase_interest",
    "support_request",
    "unknown",
]

DEFAULT_SUGGESTED_QUESTIONS = [
    "What services do you provide?",
    "Tell me about Python training.",
    "What are your course fees?",
    "How can I contact your team?",
    "I want to request a callback.",
]


class ChatSessionCreateRequest(BaseModel):
    visitor_language: Optional[str] = Field(default="auto", max_length=20)


class ChatSessionCreateResponse(BaseModel):
    session_id: str
    session_token: str
    welcome_message: str
    suggested_questions: List[str]
    started_at: datetime


class ChatMessageRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=36)
    session_token: str = Field(min_length=1, max_length=64)
    message: str = Field(min_length=1, max_length=1000)

    @field_validator("message")
    @classmethod
    def validate_message_not_blank(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty.")
        return cleaned


class StructuredAIResponse(BaseModel):
    reply: str = Field(min_length=1, max_length=3000)
    intent: IntentType = "general_enquiry"
    show_lead_form: bool = False
    suggested_service: Optional[str] = Field(default=None, max_length=150)
    suggested_questions: List[str] = Field(default_factory=list, max_length=5)


class ChatMessageOut(BaseModel):
    id: int
    role: Literal["user", "assistant"]
    content: str
    intent: Optional[str] = None
    show_lead_form: bool = False
    suggested_service: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatConversationResponse(BaseModel):
    session_id: str
    reply: str
    intent: IntentType
    show_lead_form: bool
    suggested_service: Optional[str] = None
    suggested_questions: List[str]
    created_at: datetime


class ChatHistoryResponse(BaseModel):
    session_id: str
    started_at: datetime
    last_activity_at: datetime
    messages: List[ChatMessageOut]
