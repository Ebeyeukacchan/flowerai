import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Đọc cấu hình từ file .env
load_dotenv()

# Đường dẫn tuyệt đối tới file flower_shop.db bên trong thư mục backend
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_FILE = os.path.join(BASE_DIR, "flower_shop.db").replace("\\", "/")

raw_db_url = os.getenv("DATABASE_URL", "")
if not raw_db_url or "sqlite" in raw_db_url:
    # Luôn cố định đường dẫn tuyệt đối cho SQLite để không phụ thuộc vào thư mục gõ lệnh terminal
    DATABASE_URL = f"sqlite:///{DB_FILE}"
else:
    DATABASE_URL = raw_db_url

# Cấu hình cho SQLite
connect_args = {"check_same_thread": False} if "sqlite" in DATABASE_URL else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Hàm lấy kết nối DB cho mỗi lượt gọi API
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
