from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


KnowledgeCategory = Literal[
    "company_info",
    "services",
    "courses",
    "pricing",
    "business_hours",
    "faqs",
    "contact_info",
    "policies",
]


class KnowledgeBaseCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    category: KnowledgeCategory
    content: str = Field(min_length=5, max_length=5000)
    tags: str = Field(default="", max_length=255)
    is_active: bool = True
    display_order: int = Field(default=0, ge=0, le=10000)

    @field_validator("title", "content")
    @classmethod
    def strip_text(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class KnowledgeBaseUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    category: Optional[KnowledgeCategory] = None
    content: Optional[str] = Field(default=None, min_length=5, max_length=5000)
    tags: Optional[str] = Field(default=None, max_length=255)
    is_active: Optional[bool] = None
    display_order: Optional[int] = Field(default=None, ge=0, le=10000)


class KnowledgeBaseOut(BaseModel):
    id: int
    title: str
    category: str
    content: str
    tags: str
    is_active: bool
    display_order: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
