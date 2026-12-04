from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.schemas.lead import LeadCreateRequest, LeadSubmissionResponse
from app.security.rate_limit import get_client_ip, rate_limiter
from app.services.lead_service import create_lead_with_automation

router = APIRouter(prefix="/api/leads", tags=["Leads"])


@router.post("", response_model=LeadSubmissionResponse, status_code=status.HTTP_201_CREATED)
def submit_lead(
    payload: LeadCreateRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    settings = get_settings()
    client_ip = get_client_ip(request)
    rate_limiter.check(f"lead:{client_ip}", max_requests=settings.RATE_LIMIT_LEAD_PER_MINUTE, window_seconds=60)

    result = create_lead_with_automation(db, payload)
    if result.duplicate_prevented:
        response.status_code = status.HTTP_200_OK
    return result
