import base64
import secrets
import time
from collections import defaultdict, deque
from typing import Optional
from fastapi import HTTPException, Request

# Cửa sổ trượt giới hạn tần suất (Rate Limiting) trong bộ nhớ theo IP + tuyến API
_RATE_BUCKETS: dict[str, deque] = defaultdict(deque)

ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
ORDER_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # bỏ 0, O, 1, I tránh nhầm


def get_client_ip(request: Optional[Request]) -> str:
    if not request:
        return "local"
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def check_rate_limit(bucket_name: str, client_ip: str, max_requests: int = 30, window_seconds: int = 60) -> None:
    key = f"{bucket_name}:{client_ip}"
    now = time.time()
    q = _RATE_BUCKETS[key]
    while q and now - q[0] > window_seconds:
        q.popleft()
    if len(q) >= max_requests:
        raise HTTPException(
            status_code=429,
            detail=f"Bạn thao tác quá nhanh. Vui lòng thử lại sau {window_seconds} giây.",
        )
    q.append(now)


def reset_rate_limits() -> None:
    _RATE_BUCKETS.clear()


def generate_secure_order_code() -> str:
    """Sinh mã đơn ngẫu nhiên 8 ký tự không tuần tự, chống đoán mã đơn."""
    suffix = "".join(secrets.choice(ORDER_CODE_ALPHABET) for _ in range(8))
    return f"DH-{suffix}"


def validate_image_base64(image_base64: Optional[str]) -> tuple[str, str]:
    """Kiểm tra MIME hợp lệ và dung lượng ảnh <= 5MB. Trả về (mime_type, raw_base64)."""
    if not image_base64 or not isinstance(image_base64, str):
        raise HTTPException(status_code=400, detail="Dữ liệu ảnh không hợp lệ.")

    mime_type = "image/jpeg"
    b64_data = image_base64.strip()
    if "," in b64_data:
        header, b64_data = b64_data.split(",", 1)
        if header.lower().startswith("data:") and ";" in header:
            mime_type = header.split(":", 1)[1].split(";", 1)[0].strip().lower()
        else:
            raise HTTPException(status_code=400, detail="Định dạng ảnh tải lên không hợp lệ.")

    if mime_type not in ALLOWED_IMAGE_MIMES:
        raise HTTPException(
            status_code=400,
            detail="Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP.",
        )

    # Ước lượng nhanh trước khi giải mã để tránh quá tải bộ nhớ
    if len(b64_data) > int(MAX_IMAGE_BYTES * 1.4):
        raise HTTPException(status_code=413, detail="Ảnh tải lên vượt quá giới hạn tối đa 5 MB.")

    try:
        decoded = base64.b64decode(b64_data, validate=True)
    except Exception:
        raise HTTPException(status_code=400, detail="Chuỗi Base64 của ảnh bị lỗi.")

    if len(decoded) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Ảnh tải lên vượt quá giới hạn tối đa 5 MB.")

    return mime_type, b64_data


def mask_name(name: str) -> str:
    parts = (name or "").strip().split()
    if not parts:
        return "***"
    if len(parts) == 1:
        p = parts[0]
        return (p[0] + "***") if len(p) > 1 else "***"
    return " ".join((p[0] + "***") for p in parts)


def mask_phone(phone: str) -> str:
    digits = (phone or "").strip()
    if len(digits) < 6:
        return "***"
    return f"{digits[:3]}****{digits[-3:]}"


def mask_address(address: str) -> str:
    addr = (address or "").strip()
    if not addr:
        return "***"
    parts = [p.strip() for p in addr.split(",") if p.strip()]
    if len(parts) >= 2:
        return f"***, {parts[-1]}"
    return "*** (đã ẩn để bảo mật)"
