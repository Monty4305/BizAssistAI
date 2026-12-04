from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.schemas.dashboard import DashboardOverviewResponse
from app.security.auth import get_current_admin
from app.services.dashboard_service import get_dashboard_overview

router = APIRouter(prefix="/api/admin/dashboard", tags=["Admin Dashboard"])


@router.get("/overview", response_model=DashboardOverviewResponse)
def dashboard_overview(
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return get_dashboard_overview(db)
