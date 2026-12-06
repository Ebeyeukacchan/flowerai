from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.database import get_db
from app.services.ai_service import generate_chat_response

router = APIRouter(prefix="/api/chat", tags=["AI Chatbot"])

class ChatRequest(BaseModel):
    message: str
    image_base64: Optional[str] = None

class ChatResponse(BaseModel):
    reply: str

@router.post("/", response_model=ChatResponse)
def chat_with_ai(req: ChatRequest, db: Session = Depends(get_db)):
    reply_text = generate_chat_response(db, req.message, req.image_base64)
    return ChatResponse(reply=reply_text)
