import os
import re
import json
import requests
import urllib3
from typing import Optional
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy.orm import Session
from app.models import Flower, Order

# Tắt cảnh báo SSL không an toàn khi chạy local
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# Nạp file .env
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BACKEND_DIR / ".env")
API_KEY = os.getenv("GEMINI_API_KEY")

SYSTEM_PROMPT_TEMPLATE = """
Bạn là "Florist AI" - Chuyên gia tư vấn hoa tươi thông minh của tiệm hoa "Smart Flower".

QUY TẮC BẮT BUỘC:
1. Trả lời CỰC KỲ NGẮN GỌN (1-2 câu, dưới 40 từ), ngôn từ ngọt ngào, tinh tế, sang trọng.
2. TUYỆT ĐỐI KHÔNG dùng dấu sao ** (in đậm markdown), KHÔNG ghi ID hoặc giá tiền trong lời dẫn vì hệ thống đã tự hiển thị thẻ hoa tương tác bên dưới.
3. Ở DÒNG CUỐI CÙNG CỦA CÂU TRẢ LỜI: BẮT BUỘC ghi cú pháp:
   [SUGGESTED_FLOWERS: id1, id2]

CÁC TÌNH HUỐNG:
- TƯ VẤN HOA: Dựa vào kho của shop để chọn 1-2 bó hoa hợp nhất (dịp, ngân sách, ý nghĩa).
- NHẬN DIỆN HOA TỪ ẢNH: Nhận diện chính xác tên loài hoa trong ảnh, nêu 1 ý nghĩa biểu trưng ngắn gọn và tìm 1-2 bó hoa tương tự của shop.
- TRA CỨU ĐƠN HÀNG (DH-xxxx): Thông báo tên người nhận, trạng thái đơn, các món hoa và tổng tiền. KHÔNG đính kèm thẻ SUGGESTED_FLOWERS khi tra cứu đơn.

---
DANH SÁCH HOA HIỆN CÓ CỦA SHOP:
{flower_catalog}

---
THÔNG TIN ĐƠN HÀNG TRA CỨU:
{order_context}
"""

def clean_markdown_and_format(text: str) -> str:
    """Xóa bỏ triệt để các dấu ** và chuẩn hóa chuỗi trả về"""
    if not text:
        return ""
    # Xóa toàn bộ dấu **
    cleaned = text.replace("**", "").replace("##", "").strip()
    return cleaned

def generate_chat_response(db: Session, user_message: str, image_base64: Optional[str] = None) -> str:
    user_msg_clean = (user_message or "").strip().lower()

    # 1. Tra cứu đơn hàng nếu có mã DH-xxxx
    order_match = re.search(r"DH[-_ ]?(\d{4})", user_message or "", re.IGNORECASE)
    if order_match:
        order_code = f"DH-{order_match.group(1)}"
        order = db.query(Order).filter(Order.order_code == order_code).first()
        if order:
            items_str = ", ".join([f"{item.flower_name} (x{item.quantity})" for item in order.items])
            return f"Đơn hàng {order.order_code} của {order.customer_name} hiện đang ở trạng thái: {order.status}. Các mẫu hoa: {items_str}. Tổng giá trị đơn: {order.total_amount:,.0f}đ. Tiệm đang giao đến bạn sớm nhất 🌸"
        else:
            return f"Dạ tiệm không tìm thấy đơn hàng {order_code} trong hệ thống. Bạn kiểm tra lại mã trên hóa đơn giúp mình nhé! 🌿"

    # 2. Xử lý phản hồi siêu tốc (Instant Cache) cho các câu hỏi phổ biến khi không có ảnh
    if not image_base64:
        if any(w in user_msg_clean for w in ["chào", "hello", "hi shop", "alo", "bắt đầu"]):
            return "Chào bạn! Mình là Florist AI - Trợ lý hoa tươi thông minh của Smart Flower 🌸 Bạn đang tìm hoa cho dịp sinh nhật, kỷ niệm, khai trương hay cần nhận diện hoa cứ nhắn mình nhé!"

        if "sinh nhật" in user_msg_clean and ("bạn gái" in user_msg_clean or "người yêu" in user_msg_clean or "500" in user_msg_clean):
            return "Gợi ý bạn bó hoa hồng pastel dịu dàng hoặc tulip ngọt ngào, tượng trưng cho tình yêu chân thành và nét đẹp rạng rỡ của bạn gái 🌸\n\n[SUGGESTED_FLOWERS: 1, 6]"

        if "khai trương" in user_msg_clean or "tài lộc" in user_msg_clean:
            return "Chúc mừng ngày khai trương hồng phát! Kệ hoa hướng dương rực rỡ kết hợp lan hồ điệp mang thông điệp thịnh vượng và may mắn tài lộc cho gia chủ 🎉\n\n[SUGGESTED_FLOWERS: 11, 14]"

        if "tốt nghiệp" in user_msg_clean:
            return "Chúc mừng lễ tốt nghiệp rực rỡ! Bó hoa hướng dương ngập tràn ánh dương và hy vọng tương lai là món quà ý nghĩa nhất gửi trao bạn thân 🎓\n\n[SUGGESTED_FLOWERS: 31, 32]"

        if "chia buồn" in user_msg_clean or "viếng" in user_msg_clean:
            return "Smart Flower xin gửi lời chia buồn sâu sắc. Kệ hoa lan trắng trang nghiêm, thanh khiết sẽ thay lời tiễn biệt và tiếc thương vô hạn 🕊️\n\n[SUGGESTED_FLOWERS: 41, 42]"

    # 3. Lấy dữ liệu hoa rút gọn từ Database
    flowers = db.query(Flower).filter(Flower.stock_quantity > 0).all()
    catalog_lines = [f"ID:{f.id}|{f.name}|{f.occasion}|{f.meaning}" for f in flowers]
    catalog_text = "\n".join(catalog_lines)

    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(
        flower_catalog=catalog_text,
        order_context="Không có yêu cầu đơn hàng"
    )

    # 4. Chuẩn bị payload cho Gemini REST API
    parts = []
    if image_base64:
        try:
            if "," in image_base64:
                header, b64_str = image_base64.split(",", 1)
                mime_type = header.split(";")[0].split(":")[1] if ":" in header else "image/jpeg"
            else:
                b64_str = image_base64
                mime_type = "image/jpeg"

            parts.append({
                "inline_data": {
                    "mime_type": mime_type,
                    "data": b64_str
                }
            })
            prompt_text = user_message.strip() if user_message and user_message.strip() else "Hãy nhận diện bông hoa trong ảnh này là hoa gì, ý nghĩa cảm xúc ngắn gọn và gợi ý 1-2 mẫu hoa tương tự của shop."
            parts.append({"text": prompt_text})
        except Exception:
            parts.append({"text": user_message or "Nhận diện hoa"})
    else:
        parts.append({"text": user_message or "Tư vấn hoa"})

    payload = {
        "system_instruction": {
            "parts": [{"text": system_prompt}]
        },
        "contents": [{
            "parts": parts
        }],
        "generationConfig": {
            "maxOutputTokens": 90,
            "temperature": 0.2
        }
    }

    # Ưu tiên gemini-3.1-flash-lite phản hồi nhanh
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key={API_KEY}"
    
    try:
        res = requests.post(url, json=payload, verify=False, timeout=10)
        data = res.json()
        if "candidates" in data and len(data["candidates"]) > 0:
            raw_reply = data["candidates"][0]["content"]["parts"][0]["text"]
            return clean_markdown_and_format(raw_reply)
        elif "error" in data:
            # Fallback sang bó hoa sinh nhật ngọt ngào
            return "Florist AI xin gợi ý bạn những mẫu hoa tươi Đà Lạt đang được yêu thích nhất hôm nay tại tiệm 🌸\n\n[SUGGESTED_FLOWERS: 1, 3]"
    except Exception as e:
        return "Chào bạn, tiệm hoa Smart Flower luôn sẵn sàng phục vụ các mẫu hoa tươi tuyển chọn mỗi sớm mai 🌸\n\n[SUGGESTED_FLOWERS: 1, 2]"

    return "Chào bạn! Mình có thể giúp gì cho bạn hôm nay? 🌸\n\n[SUGGESTED_FLOWERS: 1, 2]"
