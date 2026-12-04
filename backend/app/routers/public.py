from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.business_settings import BusinessSettings
from app.models.knowledge import KnowledgeBaseEntry
from app.schemas.chat import DEFAULT_SUGGESTED_QUESTIONS
from app.schemas.dashboard import PublicBusinessInfoResponse

router = APIRouter(prefix="/api/public", tags=["Public"])


@router.get("/business-info", response_model=PublicBusinessInfoResponse)
def get_public_business_info(db: Session = Depends(get_db)):
    settings = get_settings()
    business_settings = db.query(BusinessSettings).first()
    if not business_settings:
        from app.services.seed_service import ensure_seed_data
        ensure_seed_data(db)
        business_settings = db.query(BusinessSettings).first()

    knowledge = (
        db.query(KnowledgeBaseEntry)
        .filter(KnowledgeBaseEntry.is_active.is_(True))
        .order_by(KnowledgeBaseEntry.display_order.asc(), KnowledgeBaseEntry.id.asc())
        .all()
    )

    return PublicBusinessInfoResponse(
        settings=business_settings,
        knowledge=knowledge,
        suggested_questions=DEFAULT_SUGGESTED_QUESTIONS,
        ai_configured=bool((settings.GEMINI_API_KEY or "").strip()),
    )
