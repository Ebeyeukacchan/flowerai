from collections import defaultdict
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Flower, Order, OrderItem, User
from app.services.auth_service import get_current_user, get_current_user_optional, require_admin
from app.services.security_utils import (
    check_rate_limit,
    generate_secure_order_code,
    get_client_ip,
    mask_address,
    mask_name,
    mask_phone,
)

router = APIRouter(prefix="/api/orders", tags=["Đơn hàng"])

CONFIRMED_STATUSES = {"Đã xác nhận", "Đang giao hoa", "Đã hoàn thành"}
CANCELLED_STATUS = "Đã hủy"
MAX_QTY_PER_ITEM = 50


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


def _serialize_order(o: Order, mask_pii: bool = False) -> dict:
    return {
        "id": o.id,
        "order_code": o.order_code,
        "customer_name": mask_name(o.customer_name) if mask_pii else o.customer_name,
        "customer_phone": mask_phone(o.customer_phone) if mask_pii else o.customer_phone,
        "delivery_address": mask_address(o.delivery_address) if mask_pii else o.delivery_address,
        "card_message": o.card_message,
        "total_amount": o.total_amount,
        "status": o.status,
        "stock_deducted": bool(getattr(o, "stock_deducted", False)),
        "pii_masked": mask_pii,
        "created_at": o.created_at.isoformat() if o.created_at else "",
        "items": [
            {
                "flower_id": i.flower_id,
                "name": i.flower_name,
                "flower_name": i.flower_name,
                "quantity": i.quantity,
                "price": i.price,
            }
            for i in o.items
        ],
    }


def _deduct_order_stock_once(order: Order, db: Session) -> None:
    """Trừ tồn kho đúng một lần khi đơn hàng được xác nhận."""
    if order.stock_deducted:
        return
    for item in order.items:
        flower = db.query(Flower).filter(Flower.id == item.flower_id).first()
        if not flower:
            continue
        if flower.stock_quantity < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Sản phẩm '{flower.name}' chỉ còn {flower.stock_quantity} bó, không đủ để xác nhận đơn.",
            )
    for item in order.items:
        flower = db.query(Flower).filter(Flower.id == item.flower_id).first()
        if flower:
            flower.stock_quantity = max(0, flower.stock_quantity - item.quantity)
    order.stock_deducted = True


def _restore_order_stock_once(order: Order, db: Session) -> None:
    """Hoàn tồn kho đúng một lần khi đơn hàng bị hủy."""
    if not order.stock_deducted:
        return
    for item in order.items:
        flower = db.query(Flower).filter(Flower.id == item.flower_id).first()
        if flower:
            flower.stock_quantity += item.quantity
    order.stock_deducted = False


# 1. API Khách đặt hàng (Kiểm tra tồn kho, tính giá tại thời điểm đặt, sinh mã đơn 8 ký tự ngẫu nhiên)
@router.post("/")
def create_order(req: CreateOrderRequest, db: Session = Depends(get_db)):
    if not req.customer_name.strip() or not req.customer_phone.strip() or not req.delivery_address.strip():
        raise HTTPException(status_code=400, detail="Vui lòng nhập đầy đủ Tên, SĐT và Địa chỉ giao hoa.")
    if not req.items:
        raise HTTPException(status_code=400, detail="Giỏ hàng trống, không thể tạo đơn hàng.")

    verified_items = []
    computed_total = 0.0
    for item in req.items:
        if item.quantity <= 0 or item.quantity > MAX_QTY_PER_ITEM:
            raise HTTPException(status_code=400, detail=f"Số lượng đặt cho mỗi mẫu hoa phải từ 1 đến {MAX_QTY_PER_ITEM}.")
        flower = db.query(Flower).filter(Flower.id == item.flower_id, Flower.is_active == True).first()
        if not flower:
            raise HTTPException(status_code=400, detail=f"Sản phẩm '{item.flower_name}' không còn mở bán.")
        if flower.stock_quantity < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Sản phẩm '{flower.name}' chỉ còn {flower.stock_quantity} bó trong kho.",
            )
        verified_items.append((flower, item.quantity))
        computed_total += flower.price * item.quantity

    order_code = generate_secure_order_code()
    while db.query(Order).filter(Order.order_code == order_code).first():
        order_code = generate_secure_order_code()

    new_order = Order(
        order_code=order_code,
        customer_name=req.customer_name.strip(),
        customer_phone=req.customer_phone.strip(),
        delivery_address=req.delivery_address.strip(),
        card_message=(req.card_message or "").strip(),
        total_amount=computed_total,
        status="Chờ xác nhận",
        stock_deducted=False,
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)

    for flower, qty in verified_items:
        db.add(
            OrderItem(
                order_id=new_order.id,
                flower_id=flower.id,
                flower_name=flower.name,
                price=flower.price,
                quantity=qty,
            )
        )
    db.commit()

    return {
        "success": True,
        "message": "Đặt hàng thành công!",
        "order_code": order_code,
        "total_amount": computed_total,
    }


# 2. API Công khai: Tra cứu đơn hàng theo mã đơn (có rate limit và che PII nếu chưa đăng nhập chính chủ)
@router.get("/track/{order_code}")
def track_order_by_code(
    order_code: str,
    request: Request,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    check_rate_limit("track_order", get_client_ip(request), max_requests=25, window_seconds=60)
    clean_code = order_code.strip().upper()
    order = (
        db.query(Order)
        .filter(Order.order_code.ilike(clean_code))
        .order_by(Order.id.desc())
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng với mã này.")

    is_owner = False
    if current_user:
        if current_user.role == "admin":
            is_owner = True
        elif current_user.phone and order.customer_phone and current_user.phone.strip() == order.customer_phone.strip():
            is_owner = True
        elif current_user.full_name and order.customer_name and current_user.full_name.strip().lower() == order.customer_name.strip().lower():
            is_owner = True

    return _serialize_order(order, mask_pii=not is_owner)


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
    return [_serialize_order(o, mask_pii=False) for o in orders]


# 4. API Admin: Thống kê doanh thu 14/30 ngày, tỷ lệ trạng thái và Top 5 hoa bán chạy (PI 3.1)
@router.get("/stats")
def get_admin_stats(
    days: int = 14,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    window_days = 30 if days >= 30 else 14
    orders = db.query(Order).all()

    status_counts = defaultdict(int)
    daily_revenue = defaultdict(float)
    flower_sales = defaultdict(lambda: {"flower_id": 0, "flower_name": "", "quantity": 0, "revenue": 0.0})

    total_revenue = 0.0
    for o in orders:
        status_counts[o.status] += 1
        if o.status == CANCELLED_STATUS:
            continue
        total_revenue += float(o.total_amount or 0)
        day_key = (o.created_at or datetime.utcnow()).strftime("%Y-%m-%d")
        daily_revenue[day_key] += float(o.total_amount or 0)
        for it in o.items:
            key = it.flower_name or f"Hoa #{it.flower_id}"
            entry = flower_sales[key]
            entry["flower_id"] = it.flower_id
            entry["flower_name"] = key
            entry["quantity"] += int(it.quantity or 0)
            entry["revenue"] += float(it.price or 0) * int(it.quantity or 0)

    # Xây dựng chuỗi ngày liên tục (lấy mốc ngày mới nhất có đơn hoặc hôm nay)
    latest_date = max(
        [(o.created_at or datetime.utcnow()).date() for o in orders],
        default=datetime.utcnow().date(),
    )
    revenue_series = []
    for offset in range(window_days - 1, -1, -1):
        d = latest_date - timedelta(days=offset)
        k = d.strftime("%Y-%m-%d")
        revenue_series.append(
            {
                "date": k,
                "label": d.strftime("%d/%m"),
                "revenue": round(daily_revenue.get(k, 0.0), 2),
            }
        )

    top_flowers = sorted(
        flower_sales.values(),
        key=lambda x: (-x["quantity"], -x["revenue"]),
    )[:5]

    return {
        "window_days": window_days,
        "total_orders": len(orders),
        "total_revenue": total_revenue,
        "pending_orders": status_counts.get("Chờ xác nhận", 0),
        "status_breakdown": [
            {"status": s, "count": status_counts.get(s, 0)}
            for s in ("Chờ xác nhận", "Đã xác nhận", "Đang giao hoa", "Đã hoàn thành", "Đã hủy")
        ],
        "daily_revenue": revenue_series,
        "top_flowers": top_flowers,
    }


# 5. API Admin: Lấy danh sách tất cả đơn hàng (Yêu cầu quyền Quản trị viên)
@router.get("/")
def get_all_orders(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    orders = db.query(Order).order_by(Order.id.desc()).all()
    return [_serialize_order(o, mask_pii=False) for o in orders]


# 6. API Admin: Cập nhật trạng thái đơn hàng kèm tự động trừ/hoàn tồn kho đúng 1 lần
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

    new_status = req.status.strip()
    if new_status in CONFIRMED_STATUSES:
        _deduct_order_stock_once(order, db)
    elif new_status == CANCELLED_STATUS:
        _restore_order_stock_once(order, db)

    order.status = new_status
    db.commit()
    return {
        "success": True,
        "message": "Cập nhật trạng thái thành công!",
        "status": order.status,
        "stock_deducted": order.stock_deducted,
    }
