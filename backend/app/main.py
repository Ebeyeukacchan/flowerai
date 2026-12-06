from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, SessionLocal, engine
from app.routers import auth, chat, flowers, orders
from app.services.auth_service import seed_default_accounts

# Tự động tạo bảng Database nếu chưa có (users, flowers, orders, order_items)
Base.metadata.create_all(bind=engine)

# Khởi tạo sẵn tài khoản Admin & Khách hàng mẫu nếu chưa có
with SessionLocal() as db:
    seed_default_accounts(db)

app = FastAPI(
    title="Smart Flower Shop API",
    description="Hệ thống bán hoa tươi thông minh ứng dụng AI Chatbot & Phân quyền",
    version="1.1.0",
)

# Cấu hình CORS để cho phép Frontend kết nối
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Đăng ký các router vào hệ thống
app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(flowers.router)
app.include_router(orders.router)


@app.get("/")
def home():
    return {"message": "Flower Shop API đang hoạt động bình thường!"}
