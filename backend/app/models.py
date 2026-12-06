from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Text, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from app.database import Base

# Bảng Người dùng (Phân quyền Khách hàng & Quản trị viên)
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    phone = Column(String(20), nullable=True)
    address = Column(Text, nullable=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="customer", nullable=False)  # "customer" | "admin"
    created_at = Column(DateTime, default=datetime.utcnow)

# Bảng Hoa (Chỉ khai báo 1 lần duy nhất)
class Flower(Base):
    __tablename__ = "flowers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    price = Column(Float, nullable=False)
    image_url = Column(String(500), nullable=True)
    main_flowers = Column(String(255))
    color_tone = Column(String(100))
    occasion = Column(String(255))
    target_audience = Column(String(255))
    meaning = Column(Text)
    description = Column(Text)
    stock_quantity = Column(Integer, default=10)

# Bảng Đơn hàng
class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_code = Column(String(50), unique=True, index=True)
    customer_name = Column(String(255), nullable=False)
    customer_phone = Column(String(20), nullable=False)
    delivery_address = Column(Text, nullable=False)
    card_message = Column(Text, nullable=True)
    total_amount = Column(Float, nullable=False)
    status = Column(String(50), default="Chờ xác nhận")
    created_at = Column(DateTime, default=datetime.utcnow)

    items = relationship("OrderItem", back_populates="order")

# Bảng Chi tiết từng bó hoa trong đơn
class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"))
    flower_id = Column(Integer, ForeignKey("flowers.id"))
    flower_name = Column(String(255))
    price = Column(Float)
    quantity = Column(Integer, default=1)

    order = relationship("Order", back_populates="items")