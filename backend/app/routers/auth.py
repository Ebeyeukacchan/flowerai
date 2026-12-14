from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.services.auth_service import (
    create_access_token,
    get_current_user,
    hash_password,
    serialize_user,
    verify_password,
)
from app.services.security_utils import check_rate_limit, get_client_ip

router = APIRouter(prefix="/api/auth", tags=["Xác thực & Phân quyền"])


class RegisterRequest(BaseModel):
    full_name: str
    email: str
    password: str
    phone: Optional[str] = ""
    address: Optional[str] = ""


class LoginRequest(BaseModel):
    email: str
    password: str
    expected_role: Optional[str] = None  # "customer" | "admin" | None


@router.post("/register")
def register_customer(req: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    check_rate_limit("auth_register", get_client_ip(request), max_requests=15, window_seconds=60)
    email = req.email.strip().lower()
    full_name = req.full_name.strip()

    if not full_name or not email or "@" not in email:
        raise HTTPException(status_code=400, detail="Vui lòng nhập họ tên và email hợp lệ.")
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Mật khẩu phải có ít nhất 6 ký tự.")

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email này đã được đăng ký. Vui lòng đăng nhập.")

    new_user = User(
        full_name=full_name,
        email=email,
        phone=(req.phone or "").strip(),
        address=(req.address or "").strip(),
        password_hash=hash_password(req.password),
        role="customer",
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token(new_user)
    return {
        "success": True,
        "message": "Đăng ký tài khoản khách hàng thành công!",
        "access_token": token,
        "user": serialize_user(new_user),
    }


@router.post("/login")
def login(req: LoginRequest, request: Request, db: Session = Depends(get_db)):
    check_rate_limit("auth_login", get_client_ip(request), max_requests=20, window_seconds=60)
    email = req.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email hoặc mật khẩu không chính xác.")

    if req.expected_role == "admin" and user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Tài khoản này là tài khoản Khách hàng, không có quyền Quản trị viên.",
        )

    token = create_access_token(user)
    return {
        "success": True,
        "message": "Đăng nhập thành công!",
        "access_token": token,
        "user": serialize_user(user),
    }


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {"user": serialize_user(current_user)}
