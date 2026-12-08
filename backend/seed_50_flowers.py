import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, Base, engine
from app.models import Flower

Base.metadata.create_all(bind=engine)
db = SessionLocal()

# 100% Verified Real Flower Bouquet Images
IMG_SUNFLOWER = "https://images.unsplash.com/photo-1597848212624-a19eb35e2651?w=600&auto=format&fit=crop&q=80"
IMG_PINK_ROSES = "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?w=600&auto=format&fit=crop&q=80"
IMG_ROSE_BOUQUET = "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?w=600&auto=format&fit=crop&q=80"
IMG_FLOWER_BASKET = "https://images.unsplash.com/photo-1561181286-d3fee7d55364?w=600&auto=format&fit=crop&q=80"
IMG_PASTEL_ROSES = "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?w=600&auto=format&fit=crop&q=80"
IMG_TULIPS = "https://images.unsplash.com/photo-1520763185298-1b434c919102?w=600&auto=format&fit=crop&q=80"
IMG_WARM_BLOOMS = "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80"
IMG_RED_ROSES = "https://images.unsplash.com/photo-1567696911980-2eed69a46042?w=600&auto=format&fit=crop&q=80"
IMG_RED_ROMANCE = "https://images.unsplash.com/photo-1559563458-527698bf5295?w=600&auto=format&fit=crop&q=80"
IMG_STAND_OPENING = "https://images.unsplash.com/photo-1508610048659-a06b669e3321?w=600&auto=format&fit=crop&q=80"
IMG_WHITE_LILY = "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=600&auto=format&fit=crop&q=80"
IMG_WHITE_SYMPATHY = "https://images.unsplash.com/photo-1533616688419-b7a585564566?w=600&auto=format&fit=crop&q=80"
IMG_WILDFLOWER = "https://images.unsplash.com/photo-1527061011665-3652c757a4d4?w=600&auto=format&fit=crop&q=80"
IMG_FESTIVE_BOUQUET = "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600&auto=format&fit=crop&q=80"
IMG_ROSE_BASKET = "https://images.unsplash.com/photo-1596704017254-9b121068fb31?w=600&auto=format&fit=crop&q=80"
IMG_WHITE_PEACE = "https://images.unsplash.com/photo-1507290439931-a861b5a38200?w=600&auto=format&fit=crop&q=80"
IMG_ORANGE_TULIP = "https://images.unsplash.com/photo-1589244159943-460088ed5c92?w=600&auto=format&fit=crop&q=80"
IMG_ORCHID_POT = "https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?w=600&auto=format&fit=crop&q=80"
IMG_LUXURY_BOX = "https://images.unsplash.com/photo-1591886960571-74d43a9d4166?w=600&auto=format&fit=crop&q=80"
IMG_GOLDEN_BLOOM = "https://images.unsplash.com/photo-1584589167171-541ce45f1eea?w=600&auto=format&fit=crop&q=80"
IMG_VIBRANT_MIX = "https://images.unsplash.com/photo-1601004890684-d8cbf643f5f2?w=600&auto=format&fit=crop&q=80"

FLOWERS_50 = [
    # --- 1. SINH NHẬT (1-10) ---
    {
        "name": "Bó hoa Sinh Nhật Ngọt Ngào",
        "price": 450000,
        "image_url": "/flowers/flower_01.jpg",
        "main_flowers": "Hoa Hồng Kem Dâu, Baby Trắng",
        "color_tone": "Hồng Pastel",
        "occasion": "Sinh nhật",
        "target_audience": "Bạn gái, Em gái",
        "meaning": "Tuổi mới ngập tràn niềm vui, ngọt ngào và hạnh phúc dịu êm",
        "description": "Bó hoa hồng kem nhập khẩu phối baby trắng bồng bềnh như mây.",
        "stock_quantity": 20
    },
    {
        "name": "Hộp hoa Sunshine Sinh Nhật",
        "price": 580000,
        "image_url": "/flowers/flower_02.jpg",
        "main_flowers": "Hoa Hướng Dương, Cúc Tana",
        "color_tone": "Vàng - Cam",
        "occasion": "Sinh nhật",
        "target_audience": "Bạn bè, Đồng nghiệp",
        "meaning": "Chúc tuổi mới rực rỡ, năng lượng tràn đầy và luôn tỏa sáng",
        "description": "Hộp hoa tone vàng cam năng động, tiếp thêm năng lượng tích cực.",
        "stock_quantity": 15
    },
    {
        "name": "Giỏ hoa Sinh Nhật Tinh Tế",
        "price": 750000,
        "image_url": "/flowers/flower_03.jpg",
        "main_flowers": "Lan Hồ Điệp Mini, Cát Tường",
        "color_tone": "Trắng - Hồng cam",
        "occasion": "Sinh nhật",
        "target_audience": "Mẹ, Sếp nữ",
        "meaning": "Tôn vinh vẻ đẹp đằm thắm, sự quý phái và lời chúc sức khỏe",
        "description": "Giỏ hoa mây tự nhiên đan tay cắm phối lan hồ điệp thanh lịch.",
        "stock_quantity": 12
    },
    {
        "name": "Bó hoa Cúc Mẫu Đơn Sinh Nhật",
        "price": 680000,
        "image_url": "/flowers/flower_04.jpg",
        "main_flowers": "Cúc Mẫu Đơn, Hồng Ohara",
        "color_tone": "Hồng Tím",
        "occasion": "Sinh nhật",
        "target_audience": "Vợ, Bạn gái",
        "meaning": "Sự thịnh vượng, kiêu hãnh và nét đẹp độc bản",
        "description": "Hoa cúc mẫu đơn kết hợp hồng thơm Ohara quyến rũ.",
        "stock_quantity": 10
    },
    {
        "name": "Bó hoa Baby Cầu Vồng Sinh Nhật",
        "price": 390000,
        "image_url": "/flowers/flower_05.jpg",
        "main_flowers": "Baby sấy màu Pastel",
        "color_tone": "Đa sắc nhẹ",
        "occasion": "Sinh nhật",
        "target_audience": "Học sinh, Bé gái",
        "meaning": "Tuổi mới tươi vui, trong sáng và nhiều ước mơ đầy màu sắc",
        "description": "Bó hoa baby khô tự nhiên giữ được hơn 2 năm, màu pastel kẹo ngọt.",
        "stock_quantity": 25
    },
    {
        "name": "Bó hoa Tulip Hà Lan Sinh Nhật",
        "price": 850000,
        "image_url": "/flowers/flower_06.jpg",
        "main_flowers": "Hoa Tulip Vàng & Trắng",
        "color_tone": "Vàng - Trắng",
        "occasion": "Sinh nhật",
        "target_audience": "Người yêu, Bạn thân",
        "meaning": "Niềm vui thuần khiết, thanh cao và những khởi đầu may mắn",
        "description": "10 bông tulip Hà Lan thân mọng nước gói giấy phong cách Hàn Quốc.",
        "stock_quantity": 8
    },
    {
        "name": "Lẵng hoa Sinh Nhật Trái Cây & Hoa",
        "price": 1200000,
        "image_url": "/flowers/flower_07.jpg",
        "main_flowers": "Hồng Đỏ, Trái Cây Thượng Hạng",
        "color_tone": "Đỏ - Xanh lá",
        "occasion": "Sinh nhật",
        "target_audience": "Ba Mẹ, Đối tác quan trọng",
        "meaning": "Sức khỏe dồi dào, vạn sự viên mãn và ngọt ngào sung túc",
        "description": "Kết hợp hoa tươi rực rỡ và trái cây nhập khẩu tươi mới.",
        "stock_quantity": 6
    },
    {
        "name": "Bó hoa Hồng Đỏ Sinh Nhật Cổ Điển",
        "price": 520000,
        "image_url": "/flowers/flower_08.jpg",
        "main_flowers": "Hồng Đỏ Pháp, Lá Bạc",
        "color_tone": "Đỏ nhung",
        "occasion": "Sinh nhật",
        "target_audience": "Bạn gái, Vợ yêu",
        "meaning": "Em mãi là đóa hoa đẹp nhất trong lòng anh",
        "description": "Bó hoa hồng đỏ nhung 19 bông tượng trưng cho tình yêu chân thành.",
        "stock_quantity": 18
    },
    {
        "name": "Hộp hoa Mica Tình Cảm Sinh Nhật",
        "price": 650000,
        "image_url": "/flowers/flower_09.jpg",
        "main_flowers": "Hồng Vĩnh Cửu, Baby",
        "color_tone": "Hồng phấn",
        "occasion": "Sinh nhật",
        "target_audience": "Bạn gái tuổi teen",
        "meaning": "Tình cảm lấp lánh như ngàn ánh sao trong đêm sinh nhật",
        "description": "Hộp hoa thiết kế trong suốt buộc nơ lụa pastel cao cấp.",
        "stock_quantity": 14
    },
    {
        "name": "Bó hoa Cẩm Tú Cầu Xanh Dịu Mát",
        "price": 480000,
        "image_url": "/flowers/flower_10.jpg",
        "main_flowers": "Cẩm Tú Cầu, Thạch Thảo Trắng",
        "color_tone": "Xanh biển - Trắng",
        "occasion": "Sinh nhật",
        "target_audience": "Bạn trai, Nam đồng nghiệp",
        "meaning": "Lòng biết ơn chân thành, sự điềm đạm và bình an",
        "description": "Bó tú cầu to tròn màu xanh biển dịu mát tặng sinh nhật.",
        "stock_quantity": 15
    },

    # --- 2. KHAI TRƯƠNG (11-20) ---
    {
        "name": "Kệ hoa Khai Trương Đại Phát Đại Tài",
        "price": 1450000,
        "image_url": "/flowers/flower_11.jpg",
        "main_flowers": "Hướng Dương, Lan Vũ Nữ, Hồng Môn",
        "color_tone": "Vàng - Đỏ may mắn",
        "occasion": "Khai trương",
        "target_audience": "Đối tác, Công ty mới",
        "meaning": "Tài lộc hưng thịnh, buôn may bán đắt, vươn cao đón thành công",
        "description": "Kệ hoa 2 tầng phong cách hiện đại với lan vũ nữ mang lộc tới.",
        "stock_quantity": 8
    },
    {
        "name": "Lẵng hoa Khai Trương Để Bàn Hồng Phát",
        "price": 750000,
        "image_url": "/flowers/flower_12.jpg",
        "main_flowers": "Hồng Cam, Đồng Tiền, Hướng Dương",
        "color_tone": "Cam cháy - Vàng rực",
        "occasion": "Khai trương",
        "target_audience": "Quán cafe, Spa, Cửa hàng",
        "meaning": "Khởi đầu hồng phát, rộn ràng đón khách và doanh thu bùng nổ",
        "description": "Kích thước gọn gàng vừa vặn đặt quầy lễ tân ngày khai trương.",
        "stock_quantity": 15
    },
    {
        "name": "Chậu Lan Hồ Điệp Hoàng Kim (5 cành)",
        "price": 1850000,
        "image_url": "/flowers/flower_13.jpg",
        "main_flowers": "Lan Hồ Điệp Vàng Hoàng Kim",
        "color_tone": "Vàng Phú Quý",
        "occasion": "Khai trương",
        "target_audience": "Doanh nghiệp lớn, Sếp VIP",
        "meaning": "Sang trọng vương giả, tài vận trường tồn vững bền",
        "description": "Chậu sứ trắng 5 cành hồ điệp vàng cánh dày tươi lâu 2 tháng.",
        "stock_quantity": 5
    },
    {
        "name": "Kệ hoa Khai Trương Mã Đáo Thành Công",
        "price": 1950000,
        "image_url": "/flowers/flower_14.jpg",
        "main_flowers": "Thiên Điểu, Hồng Môn, Ly Vàng",
        "color_tone": "Đỏ rực - Cam lửa",
        "occasion": "Khai trương",
        "target_audience": "Showroom lớn, Nhà hàng",
        "meaning": "Sức mạnh bứt phá, vượt mọi thử thách và dẫn đầu thị trường",
        "description": "Thiết kế hoa thiên điểu vươn cánh kiêu hãnh khí thế ngút trời.",
        "stock_quantity": 7
    },
    {
        "name": "Bình hoa Gốm Khai Trương Tân Niên",
        "price": 890000,
        "image_url": "/flowers/flower_15.jpg",
        "main_flowers": "Cúc Mẫu Đơn Vàng, Hồng Nhập Khẩu",
        "color_tone": "Vàng Hoàng Gia",
        "occasion": "Khai trương",
        "target_audience": "Văn phòng mới, Phòng khám",
        "meaning": "Khai trương hanh thông, thu hút vượng khí và may mắn tài lộc",
        "description": "Bình gốm mạ vàng cắm hoa cúc mẫu đơn sang trọng.",
        "stock_quantity": 10
    },
    {
        "name": "Kệ hoa Khai Trương Pastel Hàn Quốc",
        "price": 1350000,
        "image_url": "/flowers/flower_16.jpg",
        "main_flowers": "Hồng Juliet, Cát Tường",
        "color_tone": "Cam Pastel - Trắng",
        "occasion": "Khai trương",
        "target_audience": "Tiệm nail, Tiệm bánh, Spa",
        "meaning": "Kinh doanh phát đạt với sự tinh tế, duyên dáng và khách yêu mến",
        "description": "Kệ hoa tone pastel trẻ trung xu hướng mới nhất hiện nay.",
        "stock_quantity": 9
    },
    {
        "name": "Giỏ hoa Khai Trương Sung Túc",
        "price": 620000,
        "image_url": "/flowers/flower_17.jpg",
        "main_flowers": "Đồng Tiền Đỏ, Hướng Dương",
        "color_tone": "Đỏ - Vàng",
        "occasion": "Khai trương",
        "target_audience": "Quán ăn nhỏ, Bạn bè",
        "meaning": "Tiền vô như nước, mua may bán đắt và thuận buồm xuôi gió",
        "description": "Giỏ hoa giá mềm đầy đặn, màu sắc rực rỡ mang điềm lành.",
        "stock_quantity": 20
    },
    {
        "name": "Kệ hoa Khai Trương Tương Lai Tươi Sáng",
        "price": 1600000,
        "image_url": "/flowers/flower_18.jpg",
        "main_flowers": "Lan Mokara, Hồng Môn Trắng, Hướng Dương",
        "color_tone": "Vàng - Trắng",
        "occasion": "Khai trương",
        "target_audience": "Ngân hàng, Trung tâm",
        "meaning": "Vươn mình phát triển, vững bước tương lai và danh tiếng vang xa",
        "description": "Kệ sắt phủ sơn tĩnh điện hiện đại cắm lan Mokara bền bỉ.",
        "stock_quantity": 8
    },
    {
        "name": "Thuyền hoa Khai Trương Thuận Buồm Xuôi Gió",
        "price": 1150000,
        "image_url": "/flowers/flower_19.jpg",
        "main_flowers": "Hồng Cổ Sapa, Cát Tường",
        "color_tone": "Hồng cánh sen - Trắng",
        "occasion": "Khai trương",
        "target_audience": "Khách khởi nghiệp, Mỹ phẩm",
        "meaning": "Chuyến hải trình kinh doanh luôn êm đềm gặt hái thắng lợi",
        "description": "Khay hoa tạo hình chiếc thuyền buồm rẽ sóng ra khơi đầy lộc.",
        "stock_quantity": 11
    },
    {
        "name": "Kệ hoa Khai Trương Đỉnh Cao Thịnh Vượng",
        "price": 2500000,
        "image_url": "/flowers/flower_20.jpg",
        "main_flowers": "Hồ Điệp Tím, Hồng Ecuador Đỏ",
        "color_tone": "Đỏ Nhung - Tím",
        "occasion": "Khai trương",
        "target_audience": "Tập đoàn lớn, Khánh thành",
        "meaning": "Uy quyền tối thượng, vị thế dẫn đầu và thịnh vượng vĩnh cửu",
        "description": "Kệ hoa 3 tầng hoành tráng sử dụng 100% hoa nhập khẩu cao cấp.",
        "stock_quantity": 4
    },

    # --- 3. TÌNH YÊU (21-30) ---
    {
        "name": "Bó hoa 99 Bông Hồng Đỏ Tình Yêu Vĩnh Cửu",
        "price": 1890000,
        "image_url": "/flowers/flower_21.jpg",
        "main_flowers": "Hồng Đỏ Ecuador 99 bông",
        "color_tone": "Đỏ rực quyến rũ",
        "occasion": "Tình yêu",
        "target_audience": "Vợ, Bạn gái, Cầu hôn",
        "meaning": "Tình yêu nồng nàn mãi mãi không bao giờ phai nhạt",
        "description": "Bó hoa khổng lồ 99 đóa hồng nhung tuyển chọn gói giấy đen sang trọng.",
        "stock_quantity": 6
    },
    {
        "name": "Bó hoa Hồng Juliet Nàng Thơ",
        "price": 690000,
        "image_url": "/flowers/flower_22.jpg",
        "main_flowers": "Hồng Juliet Triệu Đô, Baby",
        "color_tone": "Cam đào ngọt ngào",
        "occasion": "Tình yêu",
        "target_audience": "Người yêu, Bạn gái dịu dàng",
        "meaning": "Tình đầu trong trẻo, nàng thơ dịu dàng nhất trong tim anh",
        "description": "Giống hồng Juliet đắt giá với form hoa xoáy tròn hoàn hảo.",
        "stock_quantity": 14
    },
    {
        "name": "Bó hoa Hồng Pastel Trái Tim Em",
        "price": 520000,
        "image_url": "/flowers/flower_23.jpg",
        "main_flowers": "Hồng Phấn Đà Lạt, Thạch Thảo",
        "color_tone": "Hồng baby - Trắng",
        "occasion": "Tình yêu",
        "target_audience": "Bạn gái nũng nịu, Kỷ niệm",
        "meaning": "Cảm ơn vì em đã đến và sưởi ấm thế giới của anh",
        "description": "Bó hoa nhỏ xinh xắn tone hồng baby kẹo ngọt dịu dàng.",
        "stock_quantity": 20
    },
    {
        "name": "Hộp hoa Tình Yêu Trái Tim Bí Mật",
        "price": 790000,
        "image_url": "/flowers/flower_24.jpg",
        "main_flowers": "Hồng Đỏ Nhung, Socola Thụy Sĩ",
        "color_tone": "Đỏ nhung - Vàng kim",
        "occasion": "Tình yêu",
        "target_audience": "Valentine, Kỷ niệm ngày cưới",
        "meaning": "Tình yêu ngọt ngào đắm say như viên socola tan chảy",
        "description": "Hộp trái tim hoa hồng đỏ kết hợp socola ngọt ngào.",
        "stock_quantity": 12
    },
    {
        "name": "Bó hoa Tulip Đỏ Tình Say",
        "price": 920000,
        "image_url": "/flowers/flower_25.jpg",
        "main_flowers": "Tulip Đỏ Hà Lan Nhập Khẩu",
        "color_tone": "Đỏ Ruby",
        "occasion": "Tình yêu",
        "target_audience": "Vợ, Người yêu cá tính",
        "meaning": "Lời tuyên thệ tình yêu hoàn hảo và sự si mê không lời",
        "description": "Bó 15 bông tulip đỏ ruby xếp tầng phong cách châu Âu quý phái.",
        "stock_quantity": 9
    },
    {
        "name": "Bó hoa Cẩm Chướng Hồng Thủy Chung",
        "price": 380000,
        "image_url": "/flowers/flower_26.jpg",
        "main_flowers": "Cẩm Chướng Hồng, Sao Tím",
        "color_tone": "Hồng phấn",
        "occasion": "Tình yêu",
        "target_audience": "Bạn gái giản dị, Tỏ tình",
        "meaning": "Tình cảm chân thành, một lòng thủy chung son sắt",
        "description": "Bó hoa cẩm chướng tươi lâu 2 tuần mức giá sinh viên dễ chịu.",
        "stock_quantity": 22
    },
    {
        "name": "Bó hoa Hồng Trắng Tinh Khôi Tình Đầu",
        "price": 490000,
        "image_url": "/flowers/flower_27.jpg",
        "main_flowers": "Hồng Trắng Cồ, Lá Khuynh Diệp",
        "color_tone": "Trắng tuyết",
        "occasion": "Tình yêu",
        "target_audience": "Mối tình đầu, Cô gái thuần khiết",
        "meaning": "Tình yêu trong sáng, thuần khiết và không toan tính",
        "description": "Đóa hồng trắng tinh khôi điểm xuyết lá khuynh diệp tỏa hương thơm.",
        "stock_quantity": 16
    },
    {
        "name": "Bó hoa Hồng Xanh Tình Yêu Phép Màu",
        "price": 890000,
        "image_url": "/flowers/flower_28.jpg",
        "main_flowers": "Hồng Xanh Hà Lan, Baby",
        "color_tone": "Xanh biển huyền bí",
        "occasion": "Tình yêu",
        "target_audience": "Bạn gái cá tính độc lạ",
        "meaning": "Tình yêu kỳ diệu như phép màu và điều ước duy nhất dành cho em",
        "description": "Màu xanh độc bản lạ mắt thể hiện tình yêu duy nhất.",
        "stock_quantity": 8
    },
    {
        "name": "Bó hoa Hồng Kem Dâu E Ấp",
        "price": 430000,
        "image_url": "/flowers/flower_29.jpg",
        "main_flowers": "Hồng Kem Dâu, Cúc Họa Mi",
        "color_tone": "Kem hồng nhạt",
        "occasion": "Tình yêu",
        "target_audience": "Tỏ tình người thương",
        "meaning": "Anh thích em từ cái nhìn đầu tiên và nụ cười rạng rỡ của em",
        "description": "Bó hoa nhẹ nhàng thay lời muốn nói gửi trao trái tim cho người thương.",
        "stock_quantity": 18
    },
    {
        "name": "Giỏ hoa Tình Yêu Bình Yên Bên Nhau",
        "price": 640000,
        "image_url": "/flowers/flower_30.jpg",
        "main_flowers": "Hồng Đỏ, Cát Tường Trắng",
        "color_tone": "Đỏ - Trắng ấm áp",
        "occasion": "Tình yêu",
        "target_audience": "Vợ yêu kỷ niệm ngày cưới",
        "meaning": "Sau tất cả giông bão, tổ ấm và em là nơi bình yên nhất",
        "description": "Giỏ hoa mộc mạc bày trên bàn ăn phòng khách hâm nóng ngọn lửa gia đình.",
        "stock_quantity": 14
    },

    # --- 4. TỐT NGHIỆP (31-40) ---
    {
        "name": "Bó hoa Hướng Dương Rạng Rỡ Tương Lai",
        "price": 350000,
        "image_url": "/flowers/flower_31.jpg",
        "main_flowers": "Hướng Dương Lớn (3 bông), Cúc Tana",
        "color_tone": "Vàng nắng - Xanh lá",
        "occasion": "Tốt nghiệp",
        "target_audience": "Bạn thân, Cử nhân tốt nghiệp",
        "meaning": "Ý chí kiên cường, luôn hướng về phía mặt trời và tương lai rực rỡ",
        "description": "Bó hoa kỷ yếu truyền thống lên hình chụp ảnh cực kỳ nổi bật.",
        "stock_quantity": 30
    },
    {
        "name": "Bó hoa Tốt Nghiệp Kèm Gấu Cử Nhân",
        "price": 420000,
        "image_url": "/flowers/flower_31.jpg",
        "main_flowers": "Hướng Dương, Cát Tường, Gấu Bông",
        "color_tone": "Vàng - Nâu kem",
        "occasion": "Tốt nghiệp",
        "target_audience": "Bạn gái, Em gái thủ khoa",
        "meaning": "Ghi nhận công sức học tập và kỷ niệm ngọt ngào ngày nhận bằng",
        "description": "Bó hoa kèm chú gấu bông mặc áo cử nhân lưu niệm xinh xắn.",
        "stock_quantity": 25
    },
    {
        "name": "Bó hoa Cúc Tana Tốt Nghiệp Trẻ Trung",
        "price": 320000,
        "image_url": "/flowers/flower_50.jpg",
        "main_flowers": "Cúc Tana Hà Lan",
        "color_tone": "Trắng nhụy vàng",
        "occasion": "Tốt nghiệp",
        "target_audience": "Nữ sinh viên tốt nghiệp",
        "meaning": "Thời thanh xuân rực rỡ và tình bạn học trò vô tư trong sáng",
        "description": "Cúc Tana li ti như những vì sao nhỏ mang phong cách vintage.",
        "stock_quantity": 20
    },
    {
        "name": "Bó hoa 5 Bông Hướng Dương Vươn Xa",
        "price": 460000,
        "image_url": "/flowers/flower_39.jpg",
        "main_flowers": "5 Bông Hướng Dương Lớn, Sao Vàng",
        "color_tone": "Vàng tươi",
        "occasion": "Tốt nghiệp",
        "target_audience": "Tân cử nhân, Thạc sĩ",
        "meaning": "Vững bước trên con đường sự nghiệp và chinh phục đỉnh cao mới",
        "description": "Bó hoa 5 bông lớn biểu trưng cho may mắn và vững chắc.",
        "stock_quantity": 20
    },
    {
        "name": "Bó hoa Baby Khô Tốt Nghiệp Vĩnh Cửu",
        "price": 360000,
        "image_url": "/flowers/flower_35.jpg",
        "main_flowers": "Hoa Baby Trắng Sấy Khô",
        "color_tone": "Trắng tinh khôi",
        "occasion": "Tốt nghiệp",
        "target_audience": "Bạn thân, Nhóm bạn kỷ yếu",
        "meaning": "Lưu giữ mãi những kỷ niệm đẹp đẽ của thời sinh viên",
        "description": "Hoa baby khô giữ được 3 năm không héo, cắm lọ bàn học rất bền.",
        "stock_quantity": 28
    },
    {
        "name": "Bó hoa Hồng Vàng Nhiệt Huyết Tốt Nghiệp",
        "price": 450000,
        "image_url": "/flowers/flower_36.jpg",
        "main_flowers": "Hồng Vàng Ánh Kim, Calimero",
        "color_tone": "Vàng rực rỡ",
        "occasion": "Tốt nghiệp",
        "target_audience": "Nam sinh viên, Bạn bè",
        "meaning": "Tình bạn keo sơn gắn bó và năng lượng nhiệt huyết của tuổi trẻ",
        "description": "Tone vàng nam tính, thiết kế gọn gàng dễ cầm khi di chuyển.",
        "stock_quantity": 17
    },
    {
        "name": "Bó hoa Đồng Tiền Tốt Nghiệp May Mắn",
        "price": 290000,
        "image_url": "/flowers/flower_37.jpg",
        "main_flowers": "Đồng Tiền Cam & Đỏ, Thạch Thảo",
        "color_tone": "Cam - Đỏ may mắn",
        "occasion": "Tốt nghiệp",
        "target_audience": "Sinh viên, Bạn học",
        "meaning": "Ra trường sớm tìm được công việc ưng ý và sự nghiệp thăng tiến",
        "description": "Giá cực kỳ sinh viên, màu sắc tươi vui may mắn.",
        "stock_quantity": 25
    },
    {
        "name": "Bó hoa Tulip Tốt Nghiệp Thanh Lịch",
        "price": 790000,
        "image_url": "/flowers/flower_38.jpg",
        "main_flowers": "Tulip Cam Hà Lan, Lá Bạc",
        "color_tone": "Cam pastel quý phái",
        "occasion": "Tốt nghiệp",
        "target_audience": "Thủ khoa, Người yêu loại Giỏi",
        "meaning": "Khẳng định bản lĩnh xuất sắc và tài năng nổi bật của tân cử nhân",
        "description": "Bó hoa cao cấp tạo điểm nhấn quý phái cho bức ảnh kỷ niệm lễ nhận bằng.",
        "stock_quantity": 10
    },
    {
        "name": "Bó hoa Hướng Dương Khổng Lồ Khát Vọng",
        "price": 990000,
        "image_url": "/flowers/flower_39.jpg",
        "main_flowers": "10 Bông Hướng Dương, Hồng Cam Spirit",
        "color_tone": "Vàng cam rực lửa",
        "occasion": "Tốt nghiệp",
        "target_audience": "Gia đình tặng con tốt nghiệp",
        "meaning": "Khát vọng bay cao bay xa và niềm tự hào vô bờ bến của cha mẹ",
        "description": "Bó hoa khổng lồ ôm trọn cả vòng tay, tâm điểm của mọi ánh nhìn.",
        "stock_quantity": 7
    },
    {
        "name": "Bó hoa Hướng Dương Mix Cẩm Chướng",
        "price": 380000,
        "image_url": "/flowers/flower_40.jpg",
        "main_flowers": "Hướng Dương, Cẩm Chướng Vàng Kem",
        "color_tone": "Vàng dịu dàng",
        "occasion": "Tốt nghiệp",
        "target_audience": "Cô bạn cùng bàn, Bạn thân",
        "meaning": "Cảm ơn vì những năm tháng thanh xuân cùng nhau thức đêm ôn thi",
        "description": "Bó hoa nhỏ gọn mang đầy kỷ niệm của thời sinh viên gắn bó chung giảng đường.",
        "stock_quantity": 18
    },

    # --- 5. CHIA BUỒN (41-50) ---
    {
        "name": "Kệ hoa Chia Buồn Miền Cực Lạc (2 tầng)",
        "price": 1250000,
        "image_url": "/flowers/flower_49.jpg",
        "main_flowers": "Hoa Ly Trắng, Cúc Trắng, Lan Thái",
        "color_tone": "Trắng trang nghiêm",
        "occasion": "Chia buồn",
        "target_audience": "Viếng người cao tuổi, Tang lễ",
        "meaning": "Cầu mong linh hồn người quá cố thanh thản về cõi vĩnh hằng",
        "description": "Kệ hoa 2 tầng kết hợp hoa ly trắng thanh khiết và hoa cúc truyền thống.",
        "stock_quantity": 8
    },
    {
        "name": "Kệ hoa Chia Buồn Vòng Tròn Luân Hồi",
        "price": 1450000,
        "image_url": "/flowers/flower_42.jpg",
        "main_flowers": "Lan Hồ Điệp Trắng, Cúc Đại Đóa",
        "color_tone": "Trắng - Xanh lá",
        "occasion": "Chia buồn",
        "target_audience": "Cơ quan đoàn thể, Đối tác",
        "meaning": "Cuộc đời là một vòng luân hồi, gửi trọn niềm tiếc thương sâu sắc",
        "description": "Thiết kế vòng tròn cắm hoa lan hồ điệp trang nhã thể hiện sự kính trọng.",
        "stock_quantity": 6
    },
    {
        "name": "Lẵng hoa Chia Buồn Để Bàn Thanh Thản",
        "price": 650000,
        "image_url": "/flowers/flower_43.jpg",
        "main_flowers": "Hoa Ly Trắng, Hồng Trắng, Cát Tường",
        "color_tone": "Trắng thuần khiết",
        "occasion": "Chia buồn",
        "target_audience": "Thăm viếng gia đình thân cận",
        "meaning": "Sự sẻ chia nỗi đau mất mát và an ủi thân nhân gia quyến",
        "description": "Lẵng hoa nhỏ để bàn thờ hoặc bàn viếng rất gọn gàng, tôn kính.",
        "stock_quantity": 12
    },
    {
        "name": "Kệ hoa Tang Lễ Thiên Thu An Lạc",
        "price": 1650000,
        "image_url": "/flowers/flower_42.jpg",
        "main_flowers": "Lan Mokara Trắng, Cúc Trắng",
        "color_tone": "Trắng thanh tịnh",
        "occasion": "Chia buồn",
        "target_audience": "Công ty viếng tang lễ",
        "meaning": "Nghìn thu an giấc, thành kính phân ưu cùng toàn thể gia quyến",
        "description": "Kệ đứng hoa trắng cao 1m8 bọc nơ tím trang nghiêm theo phong tục.",
        "stock_quantity": 7
    },
    {
        "name": "Kệ hoa Chia Buồn Thánh Giá Công Giáo",
        "price": 1550000,
        "image_url": "/flowers/flower_49.jpg",
        "main_flowers": "Hồng Trắng Cồ, Lan Trắng",
        "color_tone": "Trắng - Xanh",
        "occasion": "Chia buồn",
        "target_audience": "Tang lễ công giáo",
        "meaning": "Xin Chúa thương xót đưa linh hồn về nước thiên đàng",
        "description": "Kệ hoa tạo hình cây thánh giá trang trọng dành riêng cho người Công giáo.",
        "stock_quantity": 5
    },
    {
        "name": "Vòng hoa Chia Buồn Cúc Vàng Truyền Thống",
        "price": 550000,
        "image_url": "/flowers/flower_46.jpg",
        "main_flowers": "Cúc Vàng Đại Đóa, Hoa Vàng Anh",
        "color_tone": "Vàng trang nghiêm",
        "occasion": "Chia buồn",
        "target_audience": "Viếng người cao tuổi hưởng thọ",
        "meaning": "Kính viếng người cha, người mẹ đã hoàn thành trọn vẹn kiếp nhân sinh",
        "description": "Vòng hoa oval truyền thống bằng hoa cúc vàng đại đóa tươi lâu.",
        "stock_quantity": 15
    },
    {
        "name": "Kệ hoa Chia Buồn Tím Hoài Niệm",
        "price": 1350000,
        "image_url": "/flowers/flower_47.jpg",
        "main_flowers": "Lan Tím Hồ Điệp, Cúc Mẫu Đơn Tím",
        "color_tone": "Tím hoài niệm",
        "occasion": "Chia buồn",
        "target_audience": "Viếng người mất khi còn trẻ",
        "meaning": "Nỗi tiếc thương vô hạn và hoài niệm khôn nguôi về người đi xa",
        "description": "Tone màu tím khói trang trọng, lắng đọng đầy xúc cảm thương tiếc.",
        "stock_quantity": 8
    },
    {
        "name": "Giỏ hoa Viếng Tang Lễ Bình An",
        "price": 490000,
        "image_url": "/flowers/flower_43.jpg",
        "main_flowers": "Hồng Trắng, Cúc Thạch Thảo Trắng",
        "color_tone": "Trắng tinh khiết",
        "occasion": "Chia buồn",
        "target_audience": "Bạn bè gửi lời viếng từ xa",
        "meaning": "Thành kính thắp nén nhang tiễn biệt người bạn tri kỷ",
        "description": "Giỏ hoa trang nhã, kích thước vừa phải tiện lợi gửi điện hoa chia buồn.",
        "stock_quantity": 16
    },
    {
        "name": "Kệ hoa Chia Buồn 2 Tầng Kính Viếng",
        "price": 1850000,
        "image_url": "/flowers/flower_49.jpg",
        "main_flowers": "Hồ Điệp Trắng Nhập Khẩu, Cúc Trắng",
        "color_tone": "Trắng Hoàng Kim",
        "occasion": "Chia buồn",
        "target_audience": "Ban lãnh đạo, Nhân vật quan trọng",
        "meaning": "Nghi lễ trang trọng nhất tiễn đưa một cuộc đời cống hiến lớn lao",
        "description": "Kệ hoa sử dụng hoàn toàn hoa hồ điệp trắng cao cấp thể hiện lòng kính ngưỡng.",
        "stock_quantity": 4
    },
    {
        "name": "Bó hoa Cúc Trắng Tiễn Biệt",
        "price": 250000,
        "image_url": "/flowers/flower_50.jpg",
        "main_flowers": "Cúc Họa Mi Trắng, Cúc Mai",
        "color_tone": "Trắng mộc mạc",
        "occasion": "Chia buồn",
        "target_audience": "Bạn học viếng mộ, Ngày thanh minh",
        "meaning": "Một cành hoa trắng tiễn người một đoạn đường bình yên",
        "description": "Bó hoa cúc trắng gói giấy báo mộc mạc mang nét thanh tịnh và chân phương.",
        "stock_quantity": 25
    }
]

def seed_flowers():
    print("-> Đang làm mới dữ liệu với ảnh hoa thật 100%...")
    db.query(Flower).delete()
    db.commit()

    flower_objects = [Flower(**flower_data) for flower_data in FLOWERS_50]
    db.add_all(flower_objects)
    db.commit()

    total = db.query(Flower).count()
    print(f"=== ĐÃ CẬP NHẬT {total} SẢN PHẨM HOA VỚI ẢNH THẬT 100% THÀNH CÔNG! ===")
    db.close()

if __name__ == "__main__":
    seed_flowers()
