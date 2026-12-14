from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import Base, SessionLocal, engine
from app.routers import auth, chat, flowers, orders
from app.services.auth_service import seed_default_accounts


def _run_lightweight_migrations() -> None:
    """Bổ sung cột mới (is_active, stock_deducted) cho SQLite cũ nếu chưa tồn tại."""
    with engine.begin() as conn:
        flower_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(flowers)")).fetchall()}
        if "is_active" not in flower_cols:
            conn.execute(text("ALTER TABLE flowers ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT 1"))

        order_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(orders)")).fetchall()}
        if "stock_deducted" not in order_cols:
            conn.execute(text("ALTER TABLE orders ADD COLUMN stock_deducted BOOLEAN NOT NULL DEFAULT 0"))


# Tự động tạo bảng Database nếu chưa có (users, flowers, orders, order_items, staff_handovers)
Base.metadata.create_all(bind=engine)
_run_lightweight_migrations()

# Khởi tạo sẵn tài khoản Admin & Khách hàng mẫu nếu chưa có
with SessionLocal() as db:
    seed_default_accounts(db)

app = FastAPI(
    title="Smart Flower Shop API",
    description="Hệ thống bán hoa tươi thông minh ứng dụng AI Agent (Function Calling) & Phân quyền",
    version="1.2.0",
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
