from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.database import get_db
from app.models import Flower

router = APIRouter(prefix="/api/flowers", tags=["Quản lý Hoa"])

# Định dạng dữ liệu hoa trả về cho Frontend
class FlowerResponse(BaseModel):
    id: int
    name: str
    price: float
    image_url: Optional[str] = None
    main_flowers: Optional[str] = None
    color_tone: Optional[str] = None
    occasion: Optional[str] = None
    target_audience: Optional[str] = None
    meaning: Optional[str] = None
    description: Optional[str] = None
    stock_quantity: int

    class Config:
        from_attributes = True

@router.get("/", response_model=List[FlowerResponse])
def get_all_flowers(db: Session = Depends(get_db)):
    """Lấy danh sách tất cả các mẫu hoa trong cửa hàng"""
    return db.query(Flower).all()

@router.get("/{flower_id}", response_model=FlowerResponse)
def get_flower_detail(flower_id: int, db: Session = Depends(get_db)):
    """Lấy chi tiết một bó hoa theo ID"""
    flower = db.query(Flower).filter(Flower.id == flower_id).first()
    if not flower:
        raise HTTPException(status_code=404, detail="Không tìm thấy mẫu hoa này")
    return flower