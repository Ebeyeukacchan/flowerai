import logging
import unicodedata
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.models import Flower, Order, StaffHandover, User
from app.services.security_utils import mask_address, mask_name, mask_phone

logger = logging.getLogger("smartflower.ai_tools")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")


def _norm_vi(text: str) -> str:
    s = (text or "").lower().replace("đ", "d")
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


# Khai báo Function Calling chuẩn theo đặc tả Google Gemini API (PI 2.2, PI 3.2)
GEMINI_TOOL_DECLARATIONS: List[Dict[str, Any]] = [
    {
        "name": "search_flowers",
        "description": (
            "Tìm kiếm các bó hoa đang mở bán và còn hàng trong cơ sở dữ liệu Smart Flower "
            "theo từ khóa (loài hoa, màu sắc, tên bó), mức giá tối đa (VNĐ) hoặc dịp tặng. "
            "Trả về tối đa 5 sản phẩm thật còn hàng kèm giá chính xác."
        ),
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "keyword": {
                    "type": "STRING",
                    "description": "Từ khóa loài hoa, màu sắc hoặc đối tượng tặng (vd: hồng, pastel, tulip, mẹ, để bàn). Có thể để rỗng.",
                },
                "max_price": {
                    "type": "NUMBER",
                    "description": "Mức giá tối đa tính bằng VNĐ (vd: 500000 cho 500k, 200000 cho 200k). Bỏ trống nếu không giới hạn.",
                },
                "occasion": {
                    "type": "STRING",
                    "description": "Dịp tặng (vd: Sinh nhật, Khai trương, Tình yêu, Tốt nghiệp, Chia buồn). Bỏ trống nếu không rõ.",
                },
                "sort_by": {
                    "type": "STRING",
                    "description": "Cách sắp xếp: 'relevance' (mặc định), 'price_asc' (rẻ nhất trước), 'price_desc' (cao cấp nhất trước).",
                },
            },
        },
    },
    {
        "name": "check_stock",
        "description": "Kiểm tra chính xác số lượng tồn kho và tình trạng đang bán của một bó hoa theo flower_id.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "flower_id": {
                    "type": "INTEGER",
                    "description": "Mã số nguyên (ID) của sản phẩm hoa cần kiểm tra tồn kho.",
                }
            },
            "required": ["flower_id"],
        },
    },
    {
        "name": "track_order",
        "description": (
            "Tra cứu trạng thái đơn hàng theo mã đơn (vd: DH-2881). "
            "Nếu khách chưa đăng nhập chính chủ, hệ thống tự động che thông tin cá nhân (tên, SĐT, địa chỉ) để bảo mật."
        ),
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "order_code": {
                    "type": "STRING",
                    "description": "Mã đơn hàng cần tra cứu, định dạng DH-xxxx hoặc DH-xxxxxxxx.",
                }
            },
            "required": ["order_code"],
        },
    },
    {
        "name": "handover_to_staff",
        "description": (
            "Ghi nhận yêu cầu chuyển tiếp cuộc trò chuyện sang hàng đợi nhân viên tư vấn Smart Flower "
            "khi khách muốn gặp nhân viên thật, hủy đơn, khiếu nại hoặc đặt yêu cầu đặc biệt. "
            "Lưu ý: Không được cam kết nhân viên đã đọc tin nhắn ngay lập tức."
        ),
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "conversation_id": {
                    "type": "STRING",
                    "description": "Mã phiên hội thoại hiện tại (nếu không có thì truyền 'web-session').",
                },
                "reason": {
                    "type": "STRING",
                    "description": "Tóm tắt ngắn gọn lý do khách cần gặp nhân viên.",
                },
            },
            "required": ["conversation_id"],
        },
    },
]


def tool_search_flowers(
    db: Session,
    keyword: str = "",
    max_price: Optional[float] = None,
    occasion: str = "",
    sort_by: str = "relevance",
) -> Dict[str, Any]:
    """Đọc bảng flowers, chỉ lọc sản phẩm đang bán (is_active=True) & còn hàng (stock_quantity>0), tối đa 5 kết quả."""
    query = db.query(Flower).filter(Flower.is_active == True, Flower.stock_quantity > 0)
    all_active = query.all()

    cheapest_available = min((f.price for f in all_active), default=0)
    if max_price is not None:
        try:
            max_price = float(max_price)
            if max_price < 0:
                return {"ok": False, "error": "max_price phải lớn hơn hoặc bằng 0."}
        except (TypeError, ValueError):
            return {"ok": False, "error": "max_price không phải số hợp lệ."}

    kw_norm = _norm_vi(keyword).strip()
    occ_norm = _norm_vi(occasion).strip()
    kw_tokens = [t for t in kw_norm.split() if len(t) >= 2]

    filtered = []
    for f in all_active:
        if max_price is not None and f.price > max_price:
            continue
        f_occ = _norm_vi(f.occasion or "")
        if occ_norm and occ_norm not in f_occ:
            continue
        # Tránh gợi ý hoa chia buồn trừ khi khách nhắc rõ
        if "chia buon" in f_occ and "chia buon" not in occ_norm and not any(
            w in kw_norm for w in ("chia buon", "vieng", "tang le", "cuc trang")
        ):
            continue

        blob = _norm_vi(
            f"{f.name} {f.main_flowers or ''} {f.color_tone or ''} {f.occasion or ''} "
            f"{f.target_audience or ''} {f.meaning or ''} {f.description or ''}"
        )
        score = 0
        if kw_norm and kw_norm in blob:
            score += 6
        for t in kw_tokens:
            if t in _norm_vi(f.name):
                score += 4
            elif t in blob:
                score += 2
        if kw_tokens and score == 0:
            continue
        filtered.append((score, f))

    # Nếu lọc từ khóa khắt khe không ra, nới lỏng theo max_price & occasion nhưng vẫn tôn trọng max_price!
    relaxed = False
    if not filtered and kw_tokens:
        relaxed = True
        for f in all_active:
            if max_price is not None and f.price > max_price:
                continue
            f_occ = _norm_vi(f.occasion or "")
            if occ_norm and occ_norm not in f_occ:
                continue
            if "chia buon" in f_occ and "chia buon" not in occ_norm:
                continue
            filtered.append((0, f))

    if sort_by == "price_asc":
        filtered.sort(key=lambda x: (x[1].price, -x[0], x[1].id))
    elif sort_by == "price_desc":
        filtered.sort(key=lambda x: (-x[1].price, -x[0], x[1].id))
    else:
        filtered.sort(key=lambda x: (-x[0], x[1].price, x[1].id))

    top_items = [
        {
            "id": f.id,
            "name": f.name,
            "price": f.price,
            "occasion": f.occasion,
            "color_tone": f.color_tone,
            "main_flowers": f.main_flowers,
            "target_audience": f.target_audience,
            "meaning": f.meaning,
            "stock_quantity": f.stock_quantity,
        }
        for _, f in filtered[:5]
    ]

    return {
        "ok": True,
        "count": len(top_items),
        "cheapest_shop_price": cheapest_available,
        "relaxed_keyword": relaxed,
        "flowers": top_items,
    }


def tool_check_stock(db: Session, flower_id: Any) -> Dict[str, Any]:
    """Kiểm tra tồn kho của một bó hoa; trả 404 nếu không tồn tại hoặc đã ngừng bán."""
    try:
        fid = int(flower_id)
    except (TypeError, ValueError):
        return {"ok": False, "status_code": 400, "error": "flower_id phải là số nguyên."}

    flower = db.query(Flower).filter(Flower.id == fid, Flower.is_active == True).first()
    if not flower:
        return {
            "ok": False,
            "status_code": 404,
            "error": f"Không tìm thấy sản phẩm hoa #{fid} hoặc sản phẩm đã ngừng bán.",
        }
    return {
        "ok": True,
        "status_code": 200,
        "flower_id": flower.id,
        "name": flower.name,
        "price": flower.price,
        "stock_quantity": flower.stock_quantity,
        "in_stock": flower.stock_quantity > 0,
    }


def tool_track_order(
    db: Session,
    order_code: str,
    current_user: Optional[User] = None,
) -> Dict[str, Any]:
    """Tra cứu đơn hàng theo mã đơn; che tên/SĐT/địa chỉ nếu người gọi không phải chủ đơn hoặc Admin."""
    code = (order_code or "").strip().upper()
    if not code or len(code) < 5:
        return {"ok": False, "status_code": 400, "error": "Mã đơn hàng không hợp lệ."}

    order = (
        db.query(Order)
        .filter(Order.order_code.ilike(code))
        .order_by(Order.id.desc())
        .first()
    )
    if not order:
        return {"ok": False, "status_code": 404, "error": f"Không tìm thấy đơn hàng có mã {code}."}

    is_authorized_owner = False
    if current_user:
        if current_user.role == "admin":
            is_authorized_owner = True
        elif current_user.phone and order.customer_phone and current_user.phone.strip() == order.customer_phone.strip():
            is_authorized_owner = True
        elif current_user.full_name and order.customer_name and current_user.full_name.strip().lower() == order.customer_name.strip().lower():
            is_authorized_owner = True

    return {
        "ok": True,
        "status_code": 200,
        "pii_masked": not is_authorized_owner,
        "order_code": order.order_code,
        "status": order.status,
        "customer_name": order.customer_name if is_authorized_owner else mask_name(order.customer_name),
        "customer_phone": order.customer_phone if is_authorized_owner else mask_phone(order.customer_phone),
        "delivery_address": order.delivery_address if is_authorized_owner else mask_address(order.delivery_address),
        "total_amount": order.total_amount,
        "items": [{"name": it.flower_name, "quantity": it.quantity, "price": it.price} for it in order.items],
    }


def tool_handover_to_staff(
    db: Session,
    conversation_id: str = "web-session",
    reason: str = "Khách hàng yêu cầu trao đổi trực tiếp với nhân viên",
) -> Dict[str, Any]:
    """Đánh dấu yêu cầu vào hàng đợi nhân viên; tuyệt đối không cam kết nhân viên đã đọc ngay."""
    conv_id = (conversation_id or "web-session").strip()[:90]
    clean_reason = (reason or "Yêu cầu hỗ trợ nhân viên").strip()[:400]

    record = StaffHandover(
        conversation_id=conv_id,
        reason=clean_reason,
        status="Đang chờ nhân viên",
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "ok": True,
        "ticket_id": f"HT-{record.id:04d}",
        "conversation_id": record.conversation_id,
        "status": record.status,
        "hotline": "1900 6868 - 0988 123 456",
        "note": "Yêu cầu đã được đưa vào hàng đợi hỗ trợ. Không cam kết nhân viên đã đọc ngay; khách có thể gọi hotline nếu cần gấp.",
    }


ALLOWED_TOOLS = {
    "search_flowers",
    "check_stock",
    "track_order",
    "handover_to_staff",
}


def execute_tool(
    db: Session,
    tool_name: str,
    args: Optional[Dict[str, Any]],
    current_user: Optional[User] = None,
) -> Dict[str, Any]:
    """Bộ điều phối thực thi Tool phía máy chủ: kiểm tra allowlist, tham số và ghi log đầy đủ."""
    safe_args = args if isinstance(args, dict) else {}
    logger.info("AI_TOOL_CALL name=%s args=%s user_role=%s", tool_name, safe_args, getattr(current_user, "role", "guest"))

    if tool_name not in ALLOWED_TOOLS:
        logger.warning("AI_TOOL_BLOCKED unknown_tool=%s", tool_name)
        return {"ok": False, "error": f"Tool '{tool_name}' không nằm trong danh sách cho phép."}

    try:
        if tool_name == "search_flowers":
            res = tool_search_flowers(
                db,
                keyword=str(safe_args.get("keyword") or ""),
                max_price=safe_args.get("max_price"),
                occasion=str(safe_args.get("occasion") or ""),
                sort_by=str(safe_args.get("sort_by") or "relevance"),
            )
        elif tool_name == "check_stock":
            res = tool_check_stock(db, safe_args.get("flower_id"))
        elif tool_name == "track_order":
            res = tool_track_order(db, str(safe_args.get("order_code") or ""), current_user=current_user)
        elif tool_name == "handover_to_staff":
            res = tool_handover_to_staff(
                db,
                conversation_id=str(safe_args.get("conversation_id") or "web-session"),
                reason=str(safe_args.get("reason") or ""),
            )
        else:
            res = {"ok": False, "error": "Tool chưa được hỗ trợ."}
    except Exception as exc:
        logger.exception("AI_TOOL_ERROR name=%s err=%s", tool_name, exc)
        res = {"ok": False, "error": "Lỗi nội bộ khi thực thi công cụ."}

    logger.info("AI_TOOL_RESULT name=%s ok=%s", tool_name, res.get("ok"))
    return res
