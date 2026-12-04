from datetime import timezone
import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.models.automation import AutomationLog, FollowUpTask
from app.models.base_utils import utcnow
from app.schemas.dashboard import (
    FollowUpTaskOut,
    PaginatedAutomationLogsResponse,
    PaginatedTasksResponse,
)
from app.schemas.lead import AutomationLogOut
from app.security.auth import get_current_admin

router = APIRouter(prefix="/api/admin", tags=["Admin Automation & Tasks"])


def _ensure_utc(dt):
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def _serialize_task(task: FollowUpTask) -> FollowUpTaskOut:
    now = utcnow()
    due_at = _ensure_utc(task.due_at)
    is_overdue = task.status == "Pending" and due_at < now
    return FollowUpTaskOut(
        id=task.id,
        lead_id=task.lead_id,
        lead_reference=task.lead.lead_reference if task.lead else "",
        lead_name=task.lead.full_name if task.lead else "",
        lead_email=task.lead.email if task.lead else "",
        lead_mobile=task.lead.mobile if task.lead else "",
        interested_service=task.lead.interested_service if task.lead else "",
        title=task.title,
        description=task.description,
        status=task.status,
        due_at=task.due_at,
        completed_at=task.completed_at,
        created_at=task.created_at,
        is_overdue=is_overdue,
    )


@router.get("/automation-logs", response_model=PaginatedAutomationLogsResponse)
def list_automation_logs(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    workflow_name: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = db.query(AutomationLog)
    if status_filter and status_filter != "all":
        query = query.filter(AutomationLog.status == status_filter)
    if workflow_name and workflow_name != "all":
        query = query.filter(AutomationLog.workflow_name == workflow_name)

    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    rows = (
        query.order_by(AutomationLog.executed_at.desc(), AutomationLog.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    items = [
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
        for log in rows
    ]

    return PaginatedAutomationLogsResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/tasks", response_model=PaginatedTasksResponse)
def list_follow_up_tasks(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    overdue_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = db.query(FollowUpTask)
    if status_filter and status_filter != "all":
        query = query.filter(FollowUpTask.status == status_filter)
    if overdue_only:
        query = query.filter(FollowUpTask.status == "Pending", FollowUpTask.due_at < utcnow())

    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    rows = (
        query.order_by(FollowUpTask.due_at.asc(), FollowUpTask.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return PaginatedTasksResponse(
        items=[_serialize_task(task) for task in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.patch("/tasks/{task_id}/complete", response_model=FollowUpTaskOut)
def mark_task_completed(
    task_id: int,
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    task = db.query(FollowUpTask).filter(FollowUpTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Follow-up task not found.")

    task.status = "Completed"
    task.completed_at = utcnow()
    db.commit()
    db.refresh(task)
    return _serialize_task(task)


@router.patch("/tasks/{task_id}/reopen", response_model=FollowUpTaskOut)
def reopen_task(
    task_id: int,
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    task = db.query(FollowUpTask).filter(FollowUpTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Follow-up task not found.")

    task.status = "Pending"
    task.completed_at = None
    db.commit()
    db.refresh(task)
    return _serialize_task(task)
