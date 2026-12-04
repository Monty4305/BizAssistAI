from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Admin
from app.models.base_utils import utcnow
from app.models.knowledge import KnowledgeBaseEntry
from app.schemas.knowledge import (
    KnowledgeBaseCreateRequest,
    KnowledgeBaseOut,
    KnowledgeBaseUpdateRequest,
)
from app.security.auth import get_current_admin
from app.security.sanitize import sanitize_plain_text

router = APIRouter(prefix="/api/admin/knowledge", tags=["Admin Knowledge Base"])


@router.get("", response_model=List[KnowledgeBaseOut])
def list_knowledge_entries(
    category: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    q: Optional[str] = Query(default=None),
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = db.query(KnowledgeBaseEntry)
    if category and category != "all":
        query = query.filter(KnowledgeBaseEntry.category == category)
    if is_active is not None:
        query = query.filter(KnowledgeBaseEntry.is_active.is_(is_active))
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                KnowledgeBaseEntry.title.ilike(term),
                KnowledgeBaseEntry.content.ilike(term),
                KnowledgeBaseEntry.tags.ilike(term),
            )
        )
    return query.order_by(KnowledgeBaseEntry.display_order.asc(), KnowledgeBaseEntry.id.asc()).all()


@router.post("", response_model=KnowledgeBaseOut, status_code=status.HTTP_201_CREATED)
def create_knowledge_entry(
    payload: KnowledgeBaseCreateRequest,
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    entry = KnowledgeBaseEntry(
        title=sanitize_plain_text(payload.title, max_length=200),
        category=payload.category,
        content=sanitize_plain_text(payload.content, max_length=5000),
        tags=sanitize_plain_text(payload.tags, max_length=255),
        is_active=payload.is_active,
        display_order=payload.display_order,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.patch("/{entry_id}", response_model=KnowledgeBaseOut)
def update_knowledge_entry(
    entry_id: int,
    payload: KnowledgeBaseUpdateRequest,
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    entry = db.query(KnowledgeBaseEntry).filter(KnowledgeBaseEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge entry not found.")

    update_data = payload.model_dump(exclude_unset=True)
    if "title" in update_data and update_data["title"] is not None:
        entry.title = sanitize_plain_text(update_data["title"], max_length=200)
    if "category" in update_data and update_data["category"] is not None:
        entry.category = update_data["category"]
    if "content" in update_data and update_data["content"] is not None:
        entry.content = sanitize_plain_text(update_data["content"], max_length=5000)
    if "tags" in update_data and update_data["tags"] is not None:
        entry.tags = sanitize_plain_text(update_data["tags"], max_length=255)
    if "is_active" in update_data and update_data["is_active"] is not None:
        entry.is_active = update_data["is_active"]
    if "display_order" in update_data and update_data["display_order"] is not None:
        entry.display_order = update_data["display_order"]

    entry.updated_at = utcnow()
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_knowledge_entry(
    entry_id: int,
    _admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    entry = db.query(KnowledgeBaseEntry).filter(KnowledgeBaseEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge entry not found.")

    db.delete(entry)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
