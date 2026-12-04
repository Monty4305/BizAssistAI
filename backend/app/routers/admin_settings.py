from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.models.base_utils import utcnow
from app.models.business_settings import BusinessSettings
from app.schemas.business_settings import BusinessSettingsOut, BusinessSettingsUpdateRequest
from app.security.auth import get_current_admin
from app.security.sanitize import sanitize_plain_text
from app.services.seed_service import ensure_seed_data

router = APIRouter(prefix="/api/admin/settings", tags=["Admin Business Settings"])


@router.get("", response_model=BusinessSettingsOut)
def get_admin_business_settings(
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    row = db.query(BusinessSettings).first()
    if not row:
        ensure_seed_data(db)
        row = db.query(BusinessSettings).first()
    return row


@router.put("", response_model=BusinessSettingsOut)
def update_admin_business_settings(
    payload: BusinessSettingsUpdateRequest,
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    row = db.query(BusinessSettings).first()
    if not row:
        ensure_seed_data(db)
        row = db.query(BusinessSettings).first()

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if value is not None:
            setattr(row, field, sanitize_plain_text(str(value)))

    row.updated_at = utcnow()
    db.commit()
    db.refresh(row)
    return row
