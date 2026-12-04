import csv
from datetime import datetime, timedelta, timezone
import io
import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.models.base_utils import utcnow
from app.models.lead import Lead
from app.schemas.lead import (
    AutomationLogOut,
    LeadDetailOut,
    LeadOut,
    LeadStatusUpdateRequest,
    PaginatedLeadsResponse,
)
from app.security.auth import get_current_admin

router = APIRouter(prefix="/api/admin/leads", tags=["Admin Leads"])


def _apply_lead_filters(
    query,
    q: Optional[str],
    status_filter: Optional[str],
    service: Optional[str],
    source: Optional[str],
    date_from: Optional[str],
    date_to: Optional[str],
):
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Lead.full_name.ilike(term),
                Lead.email.ilike(term),
                Lead.mobile.ilike(term),
                Lead.lead_reference.ilike(term),
                Lead.interested_service.ilike(term),
            )
        )
    if status_filter and status_filter != "all":
        query = query.filter(Lead.status == status_filter)
    if service and service != "all":
        query = query.filter(Lead.interested_service.ilike(f"%{service.strip()}%"))
    if source and source != "all":
        query = query.filter(Lead.source == source)
    if date_from:
        try:
            start_dt = datetime.strptime(date_from, "%Y-%m-%d").replace(tzinfo=timezone.utc)
            query = query.filter(Lead.created_at >= start_dt)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Invalid date_from format. Use YYYY-MM-DD.") from exc
    if date_to:
        try:
            end_dt = datetime.strptime(date_to, "%Y-%m-%d").replace(tzinfo=timezone.utc) + timedelta(days=1)
            query = query.filter(Lead.created_at < end_dt)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Invalid date_to format. Use YYYY-MM-DD.") from exc
    return query


@router.get("", response_model=PaginatedLeadsResponse)
def list_leads(
    q: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    service: Optional[str] = Query(default=None),
    source: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = _apply_lead_filters(db.query(Lead), q, status_filter, service, source, date_from, date_to)
    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    rows = (
        query.order_by(Lead.created_at.desc(), Lead.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PaginatedLeadsResponse(
        items=[LeadOut.model_validate(row) for row in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/export")
def export_leads_csv(
    q: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    service: Optional[str] = Query(default=None),
    source: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = _apply_lead_filters(db.query(Lead), q, status_filter, service, source, date_from, date_to)
    rows = query.order_by(Lead.created_at.desc(), Lead.id.desc()).all()

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow([
        "Lead Reference",
        "Full Name",
        "Email",
        "Mobile",
        "Interested Service",
        "Source",
        "Status",
        "Consent Given",
        "Consent Timestamp (UTC)",
        "Created At (UTC)",
        "Message",
    ])
    for lead in rows:
        writer.writerow([
            lead.lead_reference,
            lead.full_name,
            lead.email,
            lead.mobile,
            lead.interested_service,
            lead.source,
            lead.status,
            "Yes" if lead.consent_given else "No",
            lead.consent_timestamp.isoformat(),
            lead.created_at.isoformat(),
            lead.message or "",
        ])

    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="bizassist-leads-export.csv"'},
    )


@router.get("/{lead_id}", response_model=LeadDetailOut)
def get_lead_detail(
    lead_id: int,
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found.")

    logs = [
        AutomationLogOut(
            id=log.id,
            workflow_name=log.workflow_name,
            trigger_event=log.trigger_event,
            lead_id=log.lead_id,
            lead_reference=lead.lead_reference,
            lead_name=lead.full_name,
            status=log.status,
            details=log.details,
            error_details=log.error_details,
            executed_at=log.executed_at,
        )
        for log in sorted(lead.automation_logs, key=lambda item: item.executed_at, reverse=True)
    ]
    base_data = LeadOut.model_validate(lead).model_dump()
    return LeadDetailOut(**base_data, automation_logs=logs)


@router.patch("/{lead_id}/status", response_model=LeadOut)
def update_lead_status(
    lead_id: int,
    payload: LeadStatusUpdateRequest,
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found.")

    lead.status = payload.status
    lead.updated_at = utcnow()
    db.commit()
    db.refresh(lead)
    return LeadOut.model_validate(lead)
