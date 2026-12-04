from datetime import timedelta
from sqlalchemy.orm import Session

from app.models.automation import AutomationLog, FollowUpTask
from app.models.business_settings import BusinessSettings
from app.models.lead import Lead
from app.services.email_service import send_admin_lead_notification


PRIMARY_WORKFLOW_NAME = "Lead Capture and Follow-up Automation"
EMAIL_WORKFLOW_NAME = "Admin Email Notification"


def run_primary_lead_automation(db: Session, lead: Lead) -> FollowUpTask:
    """Create the 24-hour follow-up task and primary workflow log within the active DB transaction.

    Prevents duplicate follow-up tasks if called repeatedly for the same lead.
    """
    existing_task = db.query(FollowUpTask).filter(FollowUpTask.lead_id == lead.id).first()
    if existing_task:
        return existing_task

    due_at = lead.created_at + timedelta(hours=24)
    task = FollowUpTask(
        lead_id=lead.id,
        title=f"Follow up with {lead.full_name} ({lead.interested_service})",
        description=(
            f"Automatically scheduled 24-hour follow-up for lead {lead.lead_reference} "
            f"captured via {lead.source}. Contact at {lead.mobile} or {lead.email}."
        ),
        status="Pending",
        due_at=due_at,
    )
    db.add(task)

    log = AutomationLog(
        workflow_name=PRIMARY_WORKFLOW_NAME,
        trigger_event="lead_created",
        lead_id=lead.id,
        status="Success",
        details=(
            f"Created follow-up task due at {due_at.isoformat()} for lead {lead.lead_reference} "
            f"(source: {lead.source})."
        ),
        error_details=None,
    )
    db.add(log)
    return task


def run_secondary_email_automation(db: Session, lead: Lead) -> AutomationLog:
    """Run optional SMTP notification workflow after the lead transaction is safely committed.

    Failures or skipped states are recorded honestly in automation_logs and never affect the stored lead.
    """
    settings_row = db.query(BusinessSettings).first()
    business_name = settings_row.business_name if settings_row else "BizAssist AI"

    result = send_admin_lead_notification(lead, business_name=business_name)
    log = AutomationLog(
        workflow_name=EMAIL_WORKFLOW_NAME,
        trigger_event="lead_created",
        lead_id=lead.id,
        status=result.status,
        details=result.details,
        error_details=result.error_details,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log
