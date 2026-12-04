from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel

from app.schemas.business_settings import BusinessSettingsOut
from app.schemas.knowledge import KnowledgeBaseOut
from app.schemas.lead import AutomationLogOut, LeadOut


class FollowUpTaskOut(BaseModel):
    id: int
    lead_id: int
    lead_reference: str
    lead_name: str
    lead_email: str
    lead_mobile: str
    interested_service: str
    title: str
    description: str
    status: Literal["Pending", "Completed"]
    due_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    is_overdue: bool = False


class PaginatedAutomationLogsResponse(BaseModel):
    items: List[AutomationLogOut]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedTasksResponse(BaseModel):
    items: List[FollowUpTaskOut]
    total: int
    page: int
    page_size: int
    total_pages: int


class TrendPoint(BaseModel):
    date: str
    count: int


class StatusCount(BaseModel):
    status: str
    count: int


class DashboardOverviewResponse(BaseModel):
    total_leads: int
    todays_leads: int
    new_leads: int
    converted_leads: int
    total_conversations: int
    successful_automations: int
    pending_follow_up_tasks: int
    overdue_follow_up_tasks: int
    lead_trends: List[TrendPoint]
    status_distribution: List[StatusCount]
    recent_leads: List[LeadOut]
    recent_automations: List[AutomationLogOut]


class AdminConversationSummary(BaseModel):
    session_id: str
    visitor_language: str
    message_count: int
    last_message_preview: Optional[str] = None
    started_at: datetime
    last_activity_at: datetime
    linked_lead_reference: Optional[str] = None
    linked_lead_name: Optional[str] = None


class PaginatedConversationsResponse(BaseModel):
    items: List[AdminConversationSummary]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminConversationDetail(BaseModel):
    session_id: str
    visitor_language: str
    started_at: datetime
    last_activity_at: datetime
    messages: List[dict]
    linked_leads: List[LeadOut]


class PublicBusinessInfoResponse(BaseModel):
    settings: BusinessSettingsOut
    knowledge: List[KnowledgeBaseOut]
    suggested_questions: List[str]
    ai_configured: bool
