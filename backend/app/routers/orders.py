import random
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Order, OrderItem, User
from app.services.auth_service import get_current_user, require_admin

router = APIRouter(prefix="/api/orders", tags=["Đơn hàng"])


class OrderItemSchema(BaseModel):
    flower_id: int
    flower_name: str
    price: float
    quantity: int

    class Config:
        from_attributes = True


class CreateOrderRequest(BaseModel):
    customer_name: str
    customer_phone: str
    delivery_address: str
    card_message: Optional[str] = ""
    total_amount: float
    items: List[OrderItemSchema]


class UpdateStatusRequest(BaseModel):
    status: str


def _serialize_order(o: Order) -> dict:
    return {
        "id": o.id,
        "order_code": o.order_code,
        "customer_name": o.customer_name,
        "customer_phone": o.customer_phone,
        "delivery_address": o.delivery_address,
        "card_message": o.card_message,
        "total_amount": o.total_amount,
        "status": o.status,
        "created_at": o.created_at.isoformat() if o.created_at else "",
        "items": [
            {
                "name": i.flower_name,
                "flower_name": i.flower_name,
                "quantity": i.quantity,
                "price": i.price,
            }
            for i in o.items
        ],
    }


# 1. API Khách đặt hàng
@router.post("/")
def create_order(req: CreateOrderRequest, db: Session = Depends(get_db)):
    order_code = f"DH-{random.randint(1000, 9999)}"

    new_order = Order(
        order_code=order_code,
        customer_name=req.customer_name,
        customer_phone=req.customer_phone,
        delivery_address=req.delivery_address,
        card_message=req.card_message,
        total_amount=req.total_amount,
        status="Chờ xác nhận",
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)

    for item in req.items:
        order_item = OrderItem(
            order_id=new_order.id,
            flower_id=item.flower_id,
            flower_name=item.flower_name,
            price=item.price,
            quantity=item.quantity,
        )
        db.add(order_item)

    db.commit()

    return {
        "success": True,
        "message": "Đặt hàng thành công!",
        "order_code": order_code,
        "total_amount": req.total_amount,
    }


# 2. API Công khai: Tra cứu đơn hàng theo mã đơn (dành cho Tiện ích Tra cứu đơn)
@router.get("/track/{order_code}")
def track_order_by_code(order_code: str, db: Session = Depends(get_db)):
    clean_code = order_code.strip().upper()
    order = (
        db.query(Order)
        .filter(Order.order_code.ilike(f"%{clean_code}%"))
        .order_by(Order.id.desc())
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng với mã này.")
    return _serialize_order(order)


# 3. API Khách hàng đã đăng nhập: Xem lịch sử đơn hàng của riêng mình
@router.get("/my")
def get_my_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conditions = []
    if current_user.phone and current_user.phone.strip():
        conditions.append(Order.customer_phone == current_user.phone.strip())
    if current_user.full_name and current_user.full_name.strip():
        conditions.append(Order.customer_name.ilike(current_user.full_name.strip()))

    if not conditions:
        return []

    orders = (
        db.query(Order)
        .filter(or_(*conditions))
        .order_by(Order.id.desc())
        .all()
    )
    return [_serialize_order(o) for o in orders]


# 4. API Admin: Lấy danh sách tất cả đơn hàng (Yêu cầu quyền Quản trị viên)
@router.get("/")
def get_all_orders(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    orders = db.query(Order).order_by(Order.id.desc()).all()
    return [_serialize_order(o) for o in orders]


# 5. API Admin: Cập nhật trạng thái đơn hàng (Yêu cầu quyền Quản trị viên)
@router.put("/{order_id}/status")
def update_order_status(
    order_id: int,
    req: UpdateStatusRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng")

    order.status = req.status
    db.commit()
    return {
        "success": True,
        "message": "Cập nhật trạng thái thành công!",
        "status": order.status,
    }
