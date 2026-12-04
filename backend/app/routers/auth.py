from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.admin import Admin
from app.schemas.auth import AdminInfo, LoginRequest, TokenResponse
from app.security.auth import create_access_token, get_current_admin, verify_password
from app.security.rate_limit import get_client_ip, rate_limiter

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def admin_login(
    payload: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    settings = get_settings()
    client_ip = get_client_ip(request)
    rate_limiter.check(f"login:{client_ip}", max_requests=settings.RATE_LIMIT_LOGIN_PER_MINUTE, window_seconds=60)

    email_normalized = payload.email.strip().lower()
    admin = db.query(Admin).filter(Admin.email == email_normalized).first()
    if not admin or not admin.is_active or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token, expires_in = create_access_token(admin.id, admin.email)
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in_seconds=expires_in,
        admin=AdminInfo.model_validate(admin),
    )


@router.get("/me", response_model=AdminInfo)
def get_current_admin_profile(current_admin: Admin = Depends(get_current_admin)):
    return AdminInfo.model_validate(current_admin)


@router.post("/logout")
def admin_logout(current_admin: Admin = Depends(get_current_admin)):
    return {"message": "Signed out successfully.", "email": current_admin.email}
