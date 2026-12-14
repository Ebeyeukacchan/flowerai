from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Flower, User
from app.services.auth_service import require_admin

router = APIRouter(prefix="/api/flowers", tags=["Quản lý Hoa"])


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
    is_active: bool = True

    class Config:
        from_attributes = True


class FlowerCreateRequest(BaseModel):
    name: str
    price: float
    stock_quantity: int = 10
    image_url: Optional[str] = "/flowers/flower_01.jpg"
    main_flowers: Optional[str] = ""
    color_tone: Optional[str] = ""
    occasion: Optional[str] = "Sinh nhật"
    target_audience: Optional[str] = "Người thương"
    meaning: Optional[str] = ""
    description: Optional[str] = ""


class FlowerUpdateRequest(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    stock_quantity: Optional[int] = None
    image_url: Optional[str] = None
    main_flowers: Optional[str] = None
    color_tone: Optional[str] = None
    occasion: Optional[str] = None
    target_audience: Optional[str] = None
    meaning: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


@router.get("/", response_model=List[FlowerResponse])
def get_all_flowers(db: Session = Depends(get_db)):
    """Lấy danh sách các mẫu hoa đang mở bán (ẩn sản phẩm đã xóa mềm)."""
    return db.query(Flower).filter(Flower.is_active == True).order_by(Flower.id.asc()).all()


@router.get("/admin/all", response_model=List[FlowerResponse])
def get_all_flowers_admin(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: lấy toàn bộ sản phẩm hoa kể cả sản phẩm đang tạm ẩn (xóa mềm)."""
    return db.query(Flower).order_by(Flower.id.desc()).all()


@router.get("/{flower_id}", response_model=FlowerResponse)
def get_flower_detail(flower_id: int, db: Session = Depends(get_db)):
    """Lấy chi tiết một bó hoa đang mở bán theo ID."""
    flower = db.query(Flower).filter(Flower.id == flower_id, Flower.is_active == True).first()
    if not flower:
        raise HTTPException(status_code=404, detail="Không tìm thấy mẫu hoa này")
    return flower


@router.post("/", response_model=FlowerResponse)
def create_flower(
    req: FlowerCreateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: thêm sản phẩm hoa mới (kiểm tra giá > 0, tồn kho >= 0)."""
    name = req.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Tên sản phẩm hoa không được để trống.")
    if req.price <= 0:
        raise HTTPException(status_code=400, detail="Giá bán sản phẩm phải lớn hơn 0.")
    if req.stock_quantity < 0:
        raise HTTPException(status_code=400, detail="Số lượng tồn kho phải lớn hơn hoặc bằng 0.")

    new_flower = Flower(
        name=name,
        price=float(req.price),
        stock_quantity=int(req.stock_quantity),
        image_url=(req.image_url or "/flowers/flower_01.jpg").strip(),
        main_flowers=(req.main_flowers or "").strip(),
        color_tone=(req.color_tone or "").strip(),
        occasion=(req.occasion or "Sinh nhật").strip(),
        target_audience=(req.target_audience or "").strip(),
        meaning=(req.meaning or "").strip(),
        description=(req.description or "").strip(),
        is_active=True,
    )
    db.add(new_flower)
    db.commit()
    db.refresh(new_flower)
    return new_flower


@router.put("/{flower_id}", response_model=FlowerResponse)
def update_flower(
    flower_id: int,
    req: FlowerUpdateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: cập nhật thông tin sản phẩm hoa (kiểm tra giá > 0, tồn kho >= 0)."""
    flower = db.query(Flower).filter(Flower.id == flower_id).first()
    if not flower:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm hoa.")

    if req.name is not None:
        clean_name = req.name.strip()
        if not clean_name:
            raise HTTPException(status_code=400, detail="Tên sản phẩm hoa không được để trống.")
        flower.name = clean_name
    if req.price is not None:
        if req.price <= 0:
            raise HTTPException(status_code=400, detail="Giá bán sản phẩm phải lớn hơn 0.")
        flower.price = float(req.price)
    if req.stock_quantity is not None:
        if req.stock_quantity < 0:
            raise HTTPException(status_code=400, detail="Số lượng tồn kho phải lớn hơn hoặc bằng 0.")
        flower.stock_quantity = int(req.stock_quantity)
    if req.image_url is not None:
        flower.image_url = req.image_url.strip()
    if req.main_flowers is not None:
        flower.main_flowers = req.main_flowers.strip()
    if req.color_tone is not None:
        flower.color_tone = req.color_tone.strip()
    if req.occasion is not None:
        flower.occasion = req.occasion.strip()
    if req.target_audience is not None:
        flower.target_audience = req.target_audience.strip()
    if req.meaning is not None:
        flower.meaning = req.meaning.strip()
    if req.description is not None:
        flower.description = req.description.strip()
    if req.is_active is not None:
        flower.is_active = bool(req.is_active)

    db.commit()
    db.refresh(flower)
    return flower


@router.delete("/{flower_id}")
def soft_delete_flower(
    flower_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Admin: xóa mềm sản phẩm hoa (is_active = False) để ẩn ngay khỏi trang khách mà giữ nguyên lịch sử đơn."""
    flower = db.query(Flower).filter(Flower.id == flower_id).first()
    if not flower:
        raise HTTPException(status_code=404, detail="Không tìm thấy sản phẩm hoa.")
    flower.is_active = False
    db.commit()
    return {"success": True, "message": f"Đã ẩn sản phẩm '{flower.name}' khỏi cửa hàng.", "id": flower.id}
