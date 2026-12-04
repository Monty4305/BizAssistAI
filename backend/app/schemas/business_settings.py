from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class BusinessSettingsOut(BaseModel):
    id: int
    business_name: str
    tagline: str
    business_description: str
    business_email: str
    business_phone: str
    address: str
    operating_hours: str
    chatbot_welcome_message: str
    demo_notice: str
    updated_at: datetime

    model_config = {"from_attributes": True}


class BusinessSettingsUpdateRequest(BaseModel):
    business_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    tagline: Optional[str] = Field(default=None, min_length=2, max_length=255)
    business_description: Optional[str] = Field(default=None, min_length=10, max_length=3000)
    business_email: Optional[EmailStr] = None
    business_phone: Optional[str] = Field(default=None, min_length=5, max_length=40)
    address: Optional[str] = Field(default=None, min_length=5, max_length=500)
    operating_hours: Optional[str] = Field(default=None, min_length=3, max_length=255)
    chatbot_welcome_message: Optional[str] = Field(default=None, min_length=5, max_length=1000)
    demo_notice: Optional[str] = Field(default=None, min_length=5, max_length=500)
