from datetime import datetime
import re
from typing import List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


LeadSource = Literal["website", "chatbot"]
LeadStatus = Literal["New", "Contacted", "Qualified", "Converted", "Closed"]


class LeadCreateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    mobile: str = Field(min_length=7, max_length=20)
    interested_service: str = Field(min_length=2, max_length=150)
    message: Optional[str] = Field(default=None, max_length=1500)
    consent_given: bool
    source: LeadSource = "website"
    chat_session_id: Optional[str] = Field(default=None, max_length=36)
    chat_session_token: Optional[str] = Field(default=None, max_length=64)
    idempotency_key: Optional[str] = Field(default=None, max_length=100)

    @field_validator("full_name", "interested_service")
    @classmethod
    def strip_required_text(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Must contain at least 2 non-space characters.")
        return cleaned

    @field_validator("mobile")
    @classmethod
    def validate_mobile(cls, v: str) -> str:
        cleaned = v.strip()
        digits = re.sub(r"[^\d]", "", cleaned)
        if len(digits) < 7 or len(digits) > 15:
            raise ValueError("Please provide a valid mobile number (7 to 15 digits).")
        if not re.match(r"^[+\d\s().-]+$", cleaned):
            raise ValueError("Mobile number contains invalid characters.")
        return cleaned

    @field_validator("consent_given")
    @classmethod
    def must_consent(cls, v: bool) -> bool:
        if v is not True:
            raise ValueError("Explicit consent is required before submitting an enquiry.")
        return v

    @field_validator("message")
    @classmethod
    def clean_optional_message(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned or None


class LeadStatusUpdateRequest(BaseModel):
    status: LeadStatus


class FollowUpTaskBrief(BaseModel):
    id: int
    title: str
    status: str
    due_at: datetime
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class AutomationLogOut(BaseModel):
    id: int
    workflow_name: str
    trigger_event: str
    lead_id: Optional[int] = None
    lead_reference: Optional[str] = None
    lead_name: Optional[str] = None
    status: str
    details: Optional[str] = None
    error_details: Optional[str] = None
    executed_at: datetime

    model_config = {"from_attributes": True}


class LeadOut(BaseModel):
    id: int
    lead_reference: str
    full_name: str
    email: str
    mobile: str
    interested_service: str
    message: Optional[str] = None
    consent_given: bool
    consent_timestamp: datetime
    source: str
    chat_session_id: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    follow_up_task: Optional[FollowUpTaskBrief] = None

    model_config = {"from_attributes": True}


class LeadDetailOut(LeadOut):
    automation_logs: List[AutomationLogOut] = []


class LeadSubmissionResponse(BaseModel):
    lead_id: int
    lead_reference: str
    status: str
    follow_up_due_at: datetime
    duplicate_prevented: bool = False
    message: str


class PaginatedLeadsResponse(BaseModel):
    items: List[LeadOut]
    total: int
    page: int
    page_size: int
    total_pages: int
