from app.database import SessionLocal, Base, engine
from app.models import Flower

# Đảm bảo bảng flowers đã được tạo trong SQLite
Base.metadata.create_all(bind=engine)
db = SessionLocal()

# Nếu trong kho chưa có hoa thì nạp mẫu 3 bó hoa này
if db.query(Flower).count() == 0:
    samples = [
        Flower(
            name="Bó hoa Nắng Sớm",
            price=350000,
            image_url="https://images.unsplash.com/photo-1597848212624-a19eb35e2651",
            main_flowers="Hoa Hướng Dương, Cúc Tana",
            color_tone="Vàng - Trắng",
            occasion="Tốt nghiệp, Chúc mừng, Khai trương",
            target_audience="Bạn thân, Em trai, Đồng nghiệp",
            meaning="Khởi đầu tươi sáng, ý chí vươn lên và niềm tin chiến thắng",
            description="Bó hoa tone vàng ấm áp tiếp thêm năng lượng và nhiệt huyết",
            stock_quantity=15
        ),
        Flower(
            name="Bó hoa Tình Nồng",
            price=550000,
            image_url="https://images.unsplash.com/photo-1518709268805-4e9042af9f23",
            main_flowers="Hoa Hồng Đỏ Ecuador, Hoa Baby Trắng",
            color_tone="Đỏ - Trắng",
            occasion="Lễ tình nhân, Kỷ niệm ngày yêu, Sinh nhật người yêu",
            target_audience="Bạn gái, Vợ",
            meaning="Tình yêu mãnh liệt, nồng cháy và gắn kết dài lâu",
            description="Bó hoa hồng đỏ rực rỡ tượng trưng cho tình yêu chân thành",
            stock_quantity=8
        ),
        Flower(
            name="Giỏ hoa Thanh Khiết",
            price=750000,
            image_url="https://images.unsplash.com/photo-1561181286-d3fee7d55364",
            main_flowers="Hoa Lan Hồ Điệp Trắng, Hoa Hồng Pastel",
            color_tone="Trắng - Hồng nhạt",
            occasion="Tặng Mẹ, Thăm hỏi, Tân gia, 8/3",
            target_audience="Mẹ, Sếp nữ, Đối tác",
            meaning="Sự tôn kính, lòng biết ơn sâu sắc và nét thanh lịch trang trọng",
            description="Giỏ hoa thiết kế sang trọng, nhã nhặn phù hợp biếu tặng",
            stock_quantity=5
        )
    ]
    db.add_all(samples)
    db.commit()
    print("-> DA NAP DU LIEU HOA MAU THANH CONG!")
else:
    print("-> Du lieu hoa da co san trong Database.")

db.close()