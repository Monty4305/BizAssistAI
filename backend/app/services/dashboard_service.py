from datetime import timedelta
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.automation import AutomationLog, FollowUpTask
from app.models.base_utils import utcnow
from app.models.chat import ChatSession
from app.models.lead import Lead
from app.schemas.dashboard import (
    DashboardOverviewResponse,
    StatusCount,
    TrendPoint,
)
from app.schemas.lead import AutomationLogOut, LeadOut


ALL_STATUSES = ["New", "Contacted", "Qualified", "Converted", "Closed"]


def get_dashboard_overview(db: Session) -> DashboardOverviewResponse:
    now = utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    total_leads = db.query(func.count(Lead.id)).scalar() or 0
    todays_leads = db.query(func.count(Lead.id)).filter(Lead.created_at >= today_start).scalar() or 0
    new_leads = db.query(func.count(Lead.id)).filter(Lead.status == "New").scalar() or 0
    converted_leads = db.query(func.count(Lead.id)).filter(Lead.status == "Converted").scalar() or 0
    total_conversations = db.query(func.count(ChatSession.id)).scalar() or 0
    successful_automations = (
        db.query(func.count(AutomationLog.id)).filter(AutomationLog.status == "Success").scalar() or 0
    )
    pending_follow_up_tasks = (
        db.query(func.count(FollowUpTask.id)).filter(FollowUpTask.status == "Pending").scalar() or 0
    )
    overdue_follow_up_tasks = (
        db.query(func.count(FollowUpTask.id))
        .filter(FollowUpTask.status == "Pending", FollowUpTask.due_at < now)
        .scalar()
        or 0
    )

    # 14-day lead generation trend built from real DB rows
    days_window = 14
    window_start = today_start - timedelta(days=days_window - 1)
    recent_lead_dates = (
        db.query(Lead.created_at)
        .filter(Lead.created_at >= window_start)
        .all()
    )
    counts_by_day: dict[str, int] = {}
    for i in range(days_window):
        day_str = (window_start + timedelta(days=i)).strftime("%Y-%m-%d")
        counts_by_day[day_str] = 0
    for (created_at,) in recent_lead_dates:
        if created_at is not None:
            day_str = created_at.strftime("%Y-%m-%d")
            if day_str in counts_by_day:
                counts_by_day[day_str] += 1

    lead_trends = [TrendPoint(date=day, count=cnt) for day, cnt in counts_by_day.items()]

    raw_status_rows = (
        db.query(Lead.status, func.count(Lead.id))
        .group_by(Lead.status)
        .all()
    )
    status_map = {row[0]: row[1] for row in raw_status_rows}
    status_distribution = [
        StatusCount(status=s, count=status_map.get(s, 0)) for s in ALL_STATUSES
    ]

    recent_leads_rows = (
        db.query(Lead)
        .order_by(Lead.created_at.desc(), Lead.id.desc())
        .limit(5)
        .all()
    )
    recent_leads = [LeadOut.model_validate(lead) for lead in recent_leads_rows]

    recent_log_rows = (
        db.query(AutomationLog)
        .order_by(AutomationLog.executed_at.desc(), AutomationLog.id.desc())
        .limit(6)
        .all()
    )
    recent_automations = [
        AutomationLogOut(
            id=log.id,
            workflow_name=log.workflow_name,
            trigger_event=log.trigger_event,
            lead_id=log.lead_id,
            lead_reference=log.lead.lead_reference if log.lead else None,
            lead_name=log.lead.full_name if log.lead else None,
            status=log.status,
            details=log.details,
            error_details=log.error_details,
            executed_at=log.executed_at,
        )
        for log in recent_log_rows
    ]

    return DashboardOverviewResponse(
        total_leads=total_leads,
        todays_leads=todays_leads,
        new_leads=new_leads,
        converted_leads=converted_leads,
        total_conversations=total_conversations,
        successful_automations=successful_automations,
        pending_follow_up_tasks=pending_follow_up_tasks,
        overdue_follow_up_tasks=overdue_follow_up_tasks,
        lead_trends=lead_trends,
        status_distribution=status_distribution,
        recent_leads=recent_leads,
        recent_automations=recent_automations,
    )
