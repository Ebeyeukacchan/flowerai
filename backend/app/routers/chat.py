from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.services.ai_service import generate_chat_response
from app.services.auth_service import get_current_user_optional
from app.services.security_utils import check_rate_limit, get_client_ip, validate_image_base64

router = APIRouter(prefix="/api/chat", tags=["AI Chatbot"])


class ChatRequest(BaseModel):
    message: str
    image_base64: Optional[str] = None
    mode: Optional[str] = None
    card_params: Optional[Dict[str, Any]] = None
    image_meta: Optional[Dict[str, Any]] = None
    conversation_id: Optional[str] = "web-session"


class ChatResponse(BaseModel):
    reply: str
    tools_used: Optional[List[str]] = None


@router.post("/", response_model=ChatResponse)
def chat_with_ai(
    req: ChatRequest,
    request: Request,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    check_rate_limit("ai_chat", get_client_ip(request), max_requests=60, window_seconds=60)

    if req.image_base64:
        validate_image_base64(req.image_base64)

    result = generate_chat_response(
        db,
        req.message,
        req.image_base64,
        mode=req.mode,
        card_params=req.card_params,
        image_meta=req.image_meta,
        current_user=current_user,
        conversation_id=req.conversation_id or "web-session",
        return_meta=True,
    )
    if isinstance(result, dict):
        return ChatResponse(reply=result["reply"], tools_used=result.get("tools_used") or [])
    return ChatResponse(reply=str(result), tools_used=[])
