import os
import re
import random
import unicodedata
import requests
import urllib3
from typing import Optional, Dict, Any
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
1. Trả lời CỰC KỲ NGẮN GỌN (1-2 câu, dưới 45 từ), ngôn từ ngọt ngào, tinh tế, sang trọng.
2. TUYỆT ĐỐI KHÔNG dùng dấu sao ** (in đậm markdown), KHÔNG ghi ID hoặc giá tiền trong lời dẫn vì hệ thống đã tự hiển thị thẻ hoa tương tác bên dưới.
3. Ở DÒNG CUỐI CÙNG CỦA CÂU TRẢ LỜI: BẮT BUỘC ghi cú pháp:
   [SUGGESTED_FLOWERS: id1, id2]

---
DANH SÁCH HOA HIỆN CÓ CỦA SHOP:
{flower_catalog}
"""


def clean_markdown_and_format(text: str) -> str:
    """Xóa bỏ triệt để các dấu ** và chuẩn hóa chuỗi trả về"""
    if not text:
        return ""
    return text.replace("**", "").replace("##", "").strip()


def normalize_vi(text: str) -> str:
    s = (text or "").lower().replace("đ", "d")
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def call_gemini(system_prompt: str, parts: list, max_tokens: int = 512, temperature: float = 0.35) -> Optional[str]:
    if not API_KEY:
        return None
    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"parts": parts}],
        "generationConfig": {
            "maxOutputTokens": max_tokens,
            "temperature": temperature,
        },
    }
    for model in ("gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-latest"):
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={API_KEY}"
            res = requests.post(url, json=payload, verify=False, timeout=15)
            if res.status_code != 200:
                continue
            data = res.json()
            candidates = data.get("candidates") or []
            if candidates:
                res_parts = candidates[0].get("content", {}).get("parts", [])
                text_chunks = [p.get("text", "") for p in res_parts if not p.get("thought") and isinstance(p.get("text"), str)]
                raw_reply = "".join(text_chunks).strip()
                if raw_reply:
                    return clean_markdown_and_format(raw_reply)
        except Exception:
            continue
    return None


def parse_card_params(message: str, card_params: Optional[Dict[str, Any]]) -> Dict[str, str]:
    occasion = (card_params or {}).get("occasion") or ""
    recipient = (card_params or {}).get("recipient") or ""
    tone = (card_params or {}).get("tone") or ""
    if not occasion:
        m = re.search(r"dịp\s*\[([^\]]+)\]", message or "", re.IGNORECASE)
        if m:
            occasion = m.group(1).strip()
    if not recipient:
        m = re.search(r"người nhận là\s*\[([^\]]+)\]", message or "", re.IGNORECASE)
        if m:
            recipient = m.group(1).strip()
    if not tone:
        m = re.search(r"phong cách\s*\[([^\]]+)\]", message or "", re.IGNORECASE)
        if m:
            tone = m.group(1).strip()
    return {
        "occasion": occasion or "Sinh nhật",
        "recipient": recipient or "người thương",
        "tone": tone or "Ngọt ngào, lãng mạn",
    }


def generate_greeting_card_local(params: Dict[str, str]) -> str:
    r = params["recipient"].strip() or "người thương"
    occ = normalize_vi(params["occasion"])
    tone = normalize_vi(params["tone"])

    tone_group = (
        "funny" if ("hai huoc" in tone or "de thuong" in tone)
        else "formal" if ("trang trong" in tone or "sau sac" in tone)
        else "romantic"
    )

    if "tinh yeu" in occ or "ky niem" in occ:
        occ_group = "love"
    elif "khai truong" in occ:
        occ_group = "opening"
    elif "tot nghiep" in occ:
        occ_group = "graduation"
    elif "xin loi" in occ or "lam lanh" in occ:
        occ_group = "apology"
    elif "tri an" in occ or "cha me" in occ or "thay co" in occ:
        occ_group = "gratitude"
    else:
        occ_group = "birthday"

    templates = {
        "birthday": {
            "romantic": [
                f"Gửi {r} thương mến, chúc mừng sinh nhật rực rỡ nhất! Mong tuổi mới mang đến cho {r} thật nhiều bình yên, những nụ cười dịu dàng và mọi giấc mơ đẹp đều nở hoa.",
                f"Chúc mừng ngày {r} đến với thế giới này! Bó hoa tươi thắm thay lời nhắn gửi: mong mỗi ngày trong tuổi mới của {r} đều ngọt ngào, được yêu thương và ngập tràn hạnh phúc.",
                f"Happy Birthday {r}! Cảm ơn vì sự hiện diện ấm áp của {r} khiến cuộc sống này thêm rạng rỡ. Chúc tuổi mới luôn xinh đẹp, rạng ngời và thật nhiều niềm vui bất ngờ.",
            ],
            "funny": [
                f"Chúc mừng sinh nhật {r} nhé! Tuổi mới chúc {r} ăn mãi không béo, tiền vào như nước, deadline tự né và lúc nào cũng tươi rói như bó hoa này nha!",
                f"Happy Birthday {r} siêu dễ thương! Thêm một tuổi mới rồi, chúc {r} bớt suy nghĩ nhiều, thêm thật nhiều trà sữa, đi du lịch mỏi chân và luôn cười tít mắt nhé!",
                f"Hú òa, chúc mừng sinh nhật {r}! Tặng bó hoa xinh xắn này để nhắc nhẹ rằng tuổi mới phải thật giàu, thật vui và mãi giữ năng lượng tích cực đỉnh chóp nha!",
            ],
            "formal": [
                f"Nhân dịp sinh nhật, kính chúc {r} bước sang tuổi mới thật nhiều sức khỏe, vạn sự hanh thông và gặt hái thêm nhiều thành công rực rỡ trong cuộc sống lẫn sự nghiệp.",
                f"Gửi đến {r} bó hoa tươi thắm cùng lời chúc mừng sinh nhật trân trọng nhất. Chúc {r} luôn giữ vững tâm thế an nhiên, gia đình hạnh phúc và mọi dự định đều viên mãn.",
                f"Chúc mừng sinh nhật {r}. Xin gửi lời chúc sức khỏe dồi dào, niềm vui trọn vẹn và một hành trình tuổi mới thật nhiều dấu ấn đáng tự hào.",
            ],
        },
        "love": {
            "romantic": [
                f"Gửi {r} của anh/em, từng cánh hoa tươi này đều mang theo nhịp đập yêu thương chân thành nhất. Cảm ơn {r} đã luôn ở bên, biến những ngày bình thường nhất trở thành kỷ niệm ngọt ngào.",
                f"Chúc mừng ngày kỷ niệm thật đẹp của chúng ta, {r} yêu dấu! Mong rằng dẫu bao mùa hoa đi qua, tay mình vẫn nắm chặt và trái tim vẫn luôn hướng về nhau dịu dàng như thuở ban đầu.",
                f"Gửi {r} thương yêu, thế giới rộng lớn nhưng nơi bình yên nhất vẫn là khi có {r} kề bên. Chúc tình yêu của chúng mình mãi nồng nàn, bền lâu và rạng rỡ như đóa hoa này.",
            ],
            "funny": [
                f"Gửi {r} đáng yêu nhất hệ mặt trời! Cảm ơn vì đã chịu đựng tính nắng mưa của mình suốt thời gian qua. Tặng bó hoa xinh này để đặt cọc cho thật nhiều năm bên nhau nữa nha!",
                f"Chúc mừng kỷ niệm của tụi mình, {r} ơi! Hứa từ nay bớt cãi nhau, tăng tần suất đi ăn ngon và thương {r} nhiều hơn hôm qua thêm một chút mỗi ngày nhé!",
                f"Gửi {r} cục cưng, hoa có thể tàn nhưng độ mê {r} thì chắc chắn chỉ có tăng chứ không giảm! Luôn vui vẻ và tiếp tục đồng hành cùng nhau nhé!",
            ],
            "formal": [
                f"Gửi {r} trân quý, nhân dịp kỷ niệm ý nghĩa này, xin gửi trọn tấm lòng trân trọng và yêu thương sâu sắc nhất. Cảm ơn {r} vì sự thấu hiểu, sẻ chia và đồng hành bền bỉ suốt chặng đường qua.",
                f"Dành tặng {r} bó hoa tươi thắm như lời tri ân cho những năm tháng bình yên bên nhau. Chúc tình cảm của chúng ta luôn vững bền, ấm áp và tràn đầy tin yêu.",
                f"Gửi {r}, cảm ơn vì đã cùng nhau xây đắp thật nhiều ký ức đáng giá. Mong hành trình phía trước của hai ta mãi ngập tràn sức khỏe, an yên và hạnh phúc trọn vẹn.",
            ],
        },
        "opening": {
            "romantic": [
                f"Chúc mừng ngày khai trương thật rực rỡ của {r}! Mong từng cánh hoa tươi mang theo làn gió may mắn, để mỗi ngày mở cửa đều ngập tràn niềm vui, khách quý ghé thăm và thành công nối tiếp.",
                f"Gửi {r} bó hoa khai trương đong đầy lời chúc tốt lành! Chúc chặng đường mới khởi đầu thật suôn sẻ, nở rộ tài lộc và tỏa sáng đúng như tâm huyết {r} đã vun đắp.",
                f"Chúc mừng {r} chính thức khai trương hồng phát! Cầu chúc mọi ước mơ đều đơm hoa kết trái, công việc thuận lợi và luôn tràn đầy cảm hứng mỗi ngày.",
            ],
            "funny": [
                f"Chúc mừng {r} khai trương đại phát! Chúc đơn nổ ting ting mỏi tay, khách ra vào tấp nập không kịp thở, doanh thu tăng vèo vèo vượt mọi KPI nha!",
                f"Khai trương hồng phát nha {r} ơi! Chúc cửa hàng lúc nào cũng đông kín khách, tiền đếm mỏi tay, làm ăn phát đạt để sớm khao anh chị em một bữa thật to nhé!",
                f"Chúc mừng {r} chính thức lên chức ông/bà chủ! Chúc vía bán hàng đỉnh chóp, khách khen nức nở, mở cửa là có lộc và phát tài rực rỡ quanh năm nha!",
            ],
            "formal": [
                f"Nhân dịp khai trương, xin trân trọng chúc {r} Khai Trương Hồng Phát – Mã Đáo Thành Công! Chúc quý cơ sở ngày càng phát triển vững mạnh, kinh doanh hưng thịnh và vươn xa hơn nữa.",
                f"Kính chúc {r} khởi đầu thuận lợi, vạn sự cát tường và gặt hái nhiều thắng lợi rực rỡ. Mong mối quan hệ hợp tác và tình cảm tốt đẹp của chúng ta ngày càng bền chặt.",
                f"Xin gửi lẵng hoa tươi thắm chúc mừng ngày khai trương trọng đại của {r}. Chúc doanh nghiệp thuận buồm xuôi gió, tài lộc dồi dào và khẳng định vững chắc vị thế trên thị trường.",
            ],
        },
        "graduation": {
            "romantic": [
                f"Chúc mừng lễ tốt nghiệp rực rỡ của {r}! Bó hoa tươi thắm này thay lời tự hào cho tất cả những nỗ lực thầm lặng của {r}. Chúc hành trình phía trước luôn ngập tràn ánh nắng và ước mơ bay cao.",
                f"Gửi {r} thương mến, vậy là một thanh xuân thật đẹp đã khép lại bằng chiếc bằng cử nhân xứng đáng! Mong {r} luôn giữ trái tim nhiệt huyết và tự tin tỏa sáng trên con đường mình chọn.",
                f"Happy Graduation {r}! Chúc cánh cửa tương lai mở ra thật dịu dàng, mang đến cho {r} công việc mơ ước, những người đồng hành tử tế và hạnh phúc trọn vẹn.",
            ],
            "funny": [
                f"Chúc mừng {r} chính thức thoát kiếp sinh viên, tốt nghiệp siêu xịn! Chúc {r} sớm tìm được công việc lương ngàn đô, sếp dễ tính và không bao giờ phải chạy deadline lúc nửa đêm nha!",
                f"Yayy, cuối cùng {r} cũng ra trường rồi! Tặng bó hoa rực rỡ mừng tân cử nhân, chúc tương lai giàu ú ụ, sự nghiệp lên như diều gặp gió và đừng quên hội bạn thân nhé!",
                f"Happy Graduation {r}! Từ hôm nay chính thức gia nhập hội người trưởng thành thành công. Chúc {r} luôn rực rỡ, ví luôn dày và nụ cười luôn tươi như hoa nhé!",
            ],
            "formal": [
                f"Xin chúc mừng {r} đã xuất sắc hoàn thành chặng đường học tập và chính thức tốt nghiệp. Chúc {r} vững bước trên hành trình sự nghiệp mới, phát huy trọn vẹn tài năng và gặt hái nhiều thành tựu vẻ vang.",
                f"Nhân ngày lễ tốt nghiệp đầy tự hào, chúc {r} luôn giữ vững bản lĩnh, trí tuệ và khát vọng vươn xa. Mong tương lai rộng mở đón chào {r} với thật nhiều cơ hội tốt đẹp.",
                f"Gửi đến tân cử nhân {r} lời chúc mừng trân trọng nhất. Thành quả hôm nay là nền tảng vững chắc cho những thành công lớn lao đang chờ đón phía trước.",
            ],
        },
        "apology": {
            "romantic": [
                f"Gửi {r} thương mến, xin lỗi vì đã vô tình làm {r} phải buồn lòng. Bó hoa nhỏ này thay lời xin lỗi chân thành nhất — mong {r} hãy nguôi giận và cho mình cơ hội được yêu thương, chăm sóc {r} chu đáo hơn mỗi ngày.",
                f"Thành thật xin lỗi {r} rất nhiều. Không điều gì quan trọng hơn nụ cười và sự bình yên của {r}. Mong từng cánh hoa dịu dàng này có thể xoa dịu phần nào nỗi buồn và sưởi ấm lại trái tim {r}.",
                f"Gửi {r}, mình đã sai và thật lòng hối lỗi. Mong {r} rộng lòng tha thứ để chúng ta lại được nhìn thấy nụ cười rạng rỡ quen thuộc của {r} nhé.",
            ],
            "funny": [
                f"Gửi {r} đáng yêu ơi, cho mình xin lỗi ngàn lần luôn ạ! Biết sai rồi, hứa ngoan ngoãn nghe lời, mời {r} đi ăn món thích nhất để chuộc lỗi. Đừng giận nữa kẻo hoa cũng buồn theo nha!",
                f"Cầu xin {r} đại nhân giơ cao đánh khẽ tha thứ cho lỗi lầm ngốc nghếch này! Gửi bó hoa siêu xinh làm vật tin chuộc lỗi, cho mình xin lại nụ cười xinh đẹp của {r} nhé!",
                f"Xin lỗi {r} thật nhiều nha! Nhận hoa xong là phải hạ hỏa 99%, còn 1% để mình dỗ dành trực tiếp bằng trà sữa và ôm thật chặt nha!",
            ],
            "formal": [
                f"Gửi {r} trân quý, xin gửi đến {r} lời xin lỗi chân thành nhất vì những thiếu sót vừa qua. Rất mong nhận được sự cảm thông và lượng thứ từ {r} để tình cảm giữa chúng ta luôn vẹn nguyên tốt đẹp.",
                f"Xin trân trọng gửi bó hoa này thay cho lời xin lỗi sâu sắc đến {r}. Mình luôn trân trọng mối quan hệ với {r} và cam kết sẽ cẩn trọng, chu đáo hơn trong thời gian tới.",
                f"Gửi {r}, thành thật xin lỗi vì sự bất tiện và phiền lòng đã gây ra. Mong {r} bỏ qua và tiếp tục dành sự tin tưởng, quý mến như trước đây.",
            ],
        },
        "gratitude": {
            "romantic": [
                f"Gửi {r} kính yêu, cảm ơn {r} vì bao tháng năm âm thầm hy sinh, chở che và dành trọn yêu thương dịu dàng nhất. Kính chúc {r} luôn mạnh khỏe, bình an và mãi giữ nụ cười rạng rỡ bên gia đình.",
                f"Từng đóa hoa tươi thắm thay lời biết ơn sâu thẳm gửi đến {r}. Cảm ơn {r} đã luôn là điểm tựa ấm áp, soi sáng và nâng bước trên mỗi chặng đường trưởng thành.",
                f"Gửi {r} thương quý, dù không phải lúc nào cũng nói thành lời, nhưng lòng biết ơn và tình yêu dành cho {r} luôn đong đầy. Chúc {r} thật nhiều sức khỏe, niềm vui và an yên mỗi ngày.",
            ],
            "funny": [
                f"Gửi {r} tuyệt vời nhất trần đời! Cảm ơn {r} vì lúc nào cũng yêu thương và bao dung hết mực. Chúc {r} luôn trẻ khỏe, vui vẻ yêu đời và cười tươi mỗi ngày nhé!",
                f"Tặng {r} bó hoa siêu xinh thay ngàn lời cảm ơn! Chúc {r} lúc nào cũng khỏe mạnh, ăn ngon ngủ kỹ, tinh thần phơi phới và mãi là thần tượng số 1 trong lòng con/em nha!",
                f"Cảm ơn {r} thật nhiều vì tất cả những điều tốt đẹp đã dành cho con/em! Chúc {r} mỗi ngày đều là một ngày vui rực rỡ và ngập tràn tiếng cười nhé!",
            ],
            "formal": [
                f"Kính gửi {r}, xin dâng tặng bó hoa tươi thắm cùng lòng tri ân sâu sắc nhất cho công lao dạy dỗ và sự dìu dắt tận tâm của {r}. Kính chúc {r} luôn dồi dào sức khỏe, hạnh phúc và bình an.",
                f"Nhân dịp đặc biệt này, xin kính chúc {r} vạn sự an khang, luôn giữ vững ngọn lửa nhiệt huyết và tiếp tục gặt hái thật nhiều niềm vui, thành công trong cuộc sống.",
                f"Gửi đến {r} lời cảm ơn chân thành và trân trọng nhất. Những bài học quý giá và tấm lòng cao đẹp của {r} sẽ mãi là hành trang đáng quý suốt cuộc đời.",
            ],
        },
    }

    pool = templates.get(occ_group, templates["birthday"]).get(tone_group, templates["birthday"]["romantic"])
    m1, m2 = random.sample(pool, 2)
    return f'Mẫu 1:\n"{m1}"\n\nMẫu 2:\n"{m2}"'


def identify_flower_local(image_meta: Optional[Dict[str, Any]]) -> str:
    fname = normalize_vi((image_meta or {}).get("filename") or "")
    dominant = ((image_meta or {}).get("dominant_color") or "unknown").lower()

    species_rules = [
        (["huong duong", "sunflower"], "Hoa Hướng Dương (Sunflower)", "Biểu tượng của ánh dương rực rỡ, niềm tin kiên định và lời chúc tương lai tươi sáng.", "Cắt vát gốc 45°, giữ mực nước bình ngập 10–15cm và đặt nơi có ánh sáng dịu nhẹ.", [31, 39]),
        (["tulip"], "Hoa Tulip Đỏ Hà Lan" if "do" in fname else "Hoa Tulip Hà Lan", "Tượng trưng cho tình yêu hoàn hảo, sự thanh lịch kiêu sa và lời chúc may mắn.", "Ưa nước mát; thả 1–2 viên đá lạnh vào bình mỗi sáng và tránh hoa quả chín.", [25, 6] if "do" in fname else [6, 38]),
        (["cam tu cau", "hydrangea"], "Hoa Cẩm Tú Cầu Xanh (Hydrangea)", "Biểu trưng cho lòng biết ơn chân thành, sự thấu hiểu sâu sắc và bình yên.", "Phun sương nhẹ lên tán hoa mỗi ngày và thay nước sạch thường xuyên.", [10, 28]),
        (["lan ho diep", "ho diep", "orchid"], "Hoa Lan Hồ Điệp Cao Cấp", "Biểu tượng của sự sang trọng, phú quý, thịnh vượng và vẻ đẹp tinh tế bền lâu.", "Tưới ẩm nhẹ vào gốc 1–2 lần/tuần, không xịt nước lên cánh hoa.", [13, 47]),
        (["cuc mau don", "peony"], "Hoa Cúc Mẫu Đơn (Peony Chrysanthemum)", "Đại diện cho sự vương giả, phú quý, niềm hạnh phúc viên mãn và nét đẹp kiêu hãnh.", "Cắt chéo gốc cành, tỉa sạch lá ngập nước và thay nước sạch mỗi ngày.", [4, 15]),
        (["baby", "gypso"], "Hoa Baby Nhập Khẩu (Gypsophila)", "Tượng trưng cho tình yêu thuần khiết, ngây thơ và sự gắn kết vĩnh cửu.", "Đặt nơi khô ráo thoáng mát; có thể treo ngược để sấy khô tự nhiên giữ rất lâu.", [5, 35]),
        (["dong tien", "gerbera"], "Hoa Đồng Tiền (Gerbera)", "Mang thông điệp may mắn, tài lộc, niềm vui tươi trẻ và năng lượng tích cực.", "Giữ mực nước vừa phải (5–7cm) để thân không bị úng, thay nước hằng ngày.", [37, 17]),
        (["cam chuong", "carnation"], "Hoa Cẩm Chướng (Carnation)", "Biểu tượng của lòng biết ơn, tình yêu thủy chung và lời chúc bình an.", "Cắt vát dưới mắt đốt cành, giữ nước sạch mát và tránh gió điều hòa.", [26, 40]),
        (["chia buon", "kinh vieng", "cuc trang", "tien biet"], "Hoa Cúc Trắng & Lan Trắng Trang Nghiêm", "Thay lời chia buồn sâu sắc, sự thành kính tiếc thương và cầu nguyện bình yên.", "Phun ẩm nhẹ vào xốp cắm hoa mỗi ngày và đặt nơi thoáng mát.", [49, 50]),
        (["khai truong", "ke hoa", "thuyen hoa"], "Hoa Chúc Mừng Khai Trương", "Chúc mừng khai trương hồng phát, tài lộc dồi dào và mã đáo thành công.", "Tưới ẩm phần xốp cắm hoa mỗi sáng và đặt kệ nơi râm mát.", [11, 14]),
        (["juliet"], "Hoa Hồng Juliet Nhập Khẩu", "Nữ hoàng hoa hồng màu cam đào ngọt ngào, biểu trưng cho tình yêu lãng mạn sang trọng.", "Cắt vát gốc 45° dưới vòi nước, vặt lá ngập nước và đặt nơi mát mẻ 18–24°C.", [22, 16]),
        (["hong xanh", "blue rose"], "Hoa Hồng Xanh Huyền Bí", "Tượng trưng cho tình yêu diệu kỳ, ước mơ độc bản và sự thủy chung trọn đời.", "Thay nước sạch mỗi ngày, cắt gốc chéo và tránh nắng gắt.", [28, 10]),
        (["hong vang", "yellow rose"], "Hoa Hồng Vàng Rực Rỡ", "Biểu tượng của tình bạn chân thành, nhiệt huyết tuổi trẻ và lời chúc thành công.", "Cắt vát cành 1–2cm mỗi ngày và thay nước mát sạch.", [36, 2]),
        (["hong trang", "white rose"], "Hoa Hồng Trắng Tinh Khôi", "Đại diện cho tình yêu trong sáng, khởi đầu tinh khôi và vẻ đẹp thanh tao.", "Tuốt sạch lá ngập nước, thay nước sạch hằng ngày.", [27, 35]),
        (["hong pastel", "hong kem", "sinh nhat ngot ngao"], "Hoa Hồng Pastel / Hồng Kem Dâu", "Mang nét đẹp ngọt ngào, dịu dàng và hạnh phúc êm đềm.", "Thay nước sạch mát hằng ngày, cắt chéo cuống 45°.", [1, 23]),
        (["hong do", "99 bong", "tinh yeu", "red rose"], "Hoa Hồng Đỏ Ecuador (Red Rose)", "Biểu tượng kinh điển của tình yêu nồng cháy, sự lãng mạn say đắm và thủy chung vĩnh cửu.", "Cắt vát gốc 45° dưới nước chảy, vặt lá ngập nước và thay nước mát mỗi ngày.", [21, 8]),
    ]

    for kws, name, meaning, care, ids in species_rules:
        if any(k in fname for k in kws):
            return f"Loài hoa nhận diện: {name}\nÝ nghĩa biểu trưng: {meaning}\nMẹo chăm sóc: {care}\n\n[SUGGESTED_FLOWERS: {', '.join(map(str, ids))}]"

    color_profiles = {
        "red": ("Hoa Hồng Đỏ (Red Rose / Tulip Đỏ)", "Sắc đỏ nhung quyến rũ là biểu tượng bất diệt của tình yêu nồng cháy và lời tỏ tình lãng mạn.", "Cắt vát gốc 45° dưới nước mát, bỏ lá ngập nước và thay nước sạch mỗi ngày.", [21, 8]),
        "pink": ("Hoa Hồng Pastel / Cúc Mẫu Đơn Hồng", "Sắc hồng dịu ngọt biểu trưng cho sự nữ tính, niềm vui ngọt ngào và tình cảm dịu êm.", "Đặt hoa nơi mát mẻ 18–24°C, thay nước mỗi ngày và cắt tỉa gốc cành 1–2cm.", [1, 23]),
        "yellow": ("Hoa Hướng Dương / Hồng Vàng Tươi", "Sắc vàng rực rỡ đại diện cho ánh dương, niềm hy vọng và lời chúc thành công rạng rỡ.", "Duy trì mực nước bình ngập 10–15cm và đặt nơi có ánh sáng tự nhiên dịu nhẹ.", [31, 36]),
        "orange": ("Hoa Hồng Juliet Cam Đào / Tulip Cam", "Tông cam ấm áp truyền tải sự nhiệt huyết, may mắn khai trương và sức sống hiện đại.", "Cắt vát gốc cành đều đặn, giữ nước mát sạch và tránh ánh nắng gắt.", [22, 38]),
        "blue": ("Hoa Cẩm Tú Cầu Xanh / Hồng Xanh", "Sắc xanh thanh mát tượng trưng cho sự bình yên, thấu hiểu chân thành và ước mơ diệu kỳ.", "Phun sương nhẹ lên cánh hoa mỗi ngày, thay nước sạch thường xuyên.", [10, 28]),
        "purple": ("Hoa Lan Hồ Điệp Tím / Cúc Mẫu Đơn Tím", "Sắc tím sang trọng đại diện cho sự thủy chung, quý phái và ngưỡng mộ chân thành.", "Đặt hoa nơi thoáng mát 20–26°C, giữ ẩm nhẹ cho gốc/xốp hoa.", [4, 47]),
        "white": ("Hoa Hồng Trắng / Baby Trắng Tinh Khôi", "Sắc trắng thuần khiết biểu trưng cho sự chân thành, khởi đầu tinh khôi và nét đẹp thanh tao.", "Dùng nước sạch mát, tỉa bỏ lá ngập nước và cắt vát cuống mỗi ngày.", [27, 35]),
    }
    name, meaning, care, ids = color_profiles.get(dominant, color_profiles["pink"])
    return f"Loài hoa nhận diện: {name}\nÝ nghĩa biểu trưng: {meaning}\nMẹo chăm sóc: {care}\n\n[SUGGESTED_FLOWERS: {', '.join(map(str, ids))}]"


def generate_chat_response(
    db: Session,
    user_message: str,
    image_base64: Optional[str] = None,
    mode: Optional[str] = None,
    card_params: Optional[Dict[str, Any]] = None,
    image_meta: Optional[Dict[str, Any]] = None,
) -> str:
    user_msg_clean = (user_message or "").strip().lower()
    mode_clean = (mode or "").strip().lower()

    # 1. CHẾ ĐỘ SOẠN THIỆP AI (ưu tiên cao nhất, không bị từ khóa tư vấn hoa chặn)
    is_card_writer = (
        mode_clean in ("card", "card_writer")
        or bool(card_params)
        or any(
            kw in user_msg_clean
            for kw in ("soạn thiệp", "lời chúc", "viết thiệp", "soạn lời chúc", "thiệp chúc", "thiệp tặng")
        )
        or ("viết" in user_msg_clean and "thiệp" in user_msg_clean)
    )
    if is_card_writer:
        params = parse_card_params(user_message, card_params)
        card_sys = (
            "Bạn là nhà thơ và chuyên gia viết thiệp tặng hoa của tiệm Smart Flower.\n"
            "QUY TẮC:\n"
            '1. Viết đúng 2 mẫu lời chúc tiếng Việt tự nhiên, tinh tế, giàu cảm xúc ("Mẫu 1:" và "Mẫu 2:"), mỗi mẫu 2-3 câu.\n'
            "2. Bám sát chính xác dịp tặng, tên người nhận và phong cách cảm xúc khách yêu cầu.\n"
            "3. KHÔNG dùng dấu ** hay ##. TUYỆT ĐỐI KHÔNG gắn thẻ [SUGGESTED_FLOWERS]."
        )
        card_prompt = (
            f'Hãy viết 2 mẫu lời chúc thiệp tặng hoa cho dịp "{params["occasion"]}", '
            f'người nhận là "{params["recipient"]}", theo phong cách "{params["tone"]}".'
        )
        ai_card = call_gemini(card_sys, [{"text": card_prompt}], max_tokens=600, temperature=0.75)
        if ai_card:
            return re.sub(r"\[SUGGESTED_FLOWERS:\s*[\d,\s]+\]", "", ai_card).strip()
        return generate_greeting_card_local(params)

    # 2. Tra cứu đơn hàng nếu có mã DH-xxxx
    order_match = re.search(r"DH[-_ ]?(\d{4})", user_message or "", re.IGNORECASE)
    if order_match:
        order_code = f"DH-{order_match.group(1)}"
        order = db.query(Order).filter(Order.order_code == order_code).first()
        if order:
            items_str = ", ".join([f"{item.flower_name} (x{item.quantity})" for item in order.items])
            return f"Đơn hàng {order.order_code} của {order.customer_name} hiện đang ở trạng thái: {order.status}. Các mẫu hoa: {items_str}. Tổng giá trị đơn: {order.total_amount:,.0f}đ. Tiệm đang giao đến bạn sớm nhất 🌸"
        return f"Dạ tiệm không tìm thấy đơn hàng {order_code} trong hệ thống. Bạn kiểm tra lại mã trên hóa đơn giúp mình nhé! 🌿"

    # 3. CHẾ ĐỘ NHẬN DIỆN HOA QUA ẢNH
    if mode_clean == "identify_flower" or image_base64:
        if image_base64 and API_KEY:
            flowers = db.query(Flower).filter(Flower.stock_quantity > 0).all()
            catalog_text = "\n".join(
                [f"ID:{f.id}|{f.name}|{f.main_flowers}|{f.color_tone}" for f in flowers]
            )
            vision_sys = (
                "Bạn là chuyên gia thực vật học & Florist AI của tiệm Smart Flower.\n"
                "QUY TẮC:\n"
                "1. Quan sát kỹ ảnh hoa khách gửi và trả lời đúng 3 dòng ngắn gọn, KHÔNG dùng dấu ** hay ##:\n"
                "Loài hoa nhận diện: <tên hoa chính xác>\n"
                "Ý nghĩa biểu trưng: <1-2 câu tinh tế>\n"
                "Mẹo chăm sóc: <1 câu ngắn gọn thực tế>\n"
                "2. Dòng cuối cùng bắt buộc gợi ý 2 ID mẫu hoa tương đồng nhất của shop:\n"
                "[SUGGESTED_FLOWERS: id1, id2]\n\n"
                f"DANH SÁCH HOA CỦA SHOP:\n{catalog_text}"
            )
            try:
                if "," in image_base64:
                    header, b64_str = image_base64.split(",", 1)
                    mime_type = header.split(";")[0].split(":")[1] if ":" in header else "image/jpeg"
                else:
                    b64_str = image_base64
                    mime_type = "image/jpeg"
                parts = [
                    {"inline_data": {"mime_type": mime_type, "data": b64_str}},
                    {"text": "Hãy nhận diện chính xác loài hoa trong ảnh này, nêu ý nghĩa biểu trưng, mẹo chăm sóc ngắn và chọn 2 mẫu hoa giống nhất của shop."},
                ]
                ai_vision = call_gemini(vision_sys, parts, max_tokens=512, temperature=0.25)
                if ai_vision:
                    return ai_vision
            except Exception:
                pass
        return identify_flower_local(image_meta)

    # 4. Lời chào nhanh
    if any(user_msg_clean == w or user_msg_clean.startswith(w + " ") or "xin chào" in user_msg_clean for w in ["chào", "hello", "hi shop", "alo", "bắt đầu"]):
        return "Chào bạn! Mình là Florist AI - Trợ lý hoa tươi thông minh của Smart Flower 🌸 Bạn đang tìm hoa cho dịp sinh nhật, kỷ niệm, khai trương, hỏi ý nghĩa loài hoa hay cần nhận diện hoa cứ nhắn mình nhé!"

    # 5. Gọi Gemini tư vấn tự do với đầy đủ 50 mẫu hoa
    flowers = db.query(Flower).filter(Flower.stock_quantity > 0).all()
    catalog_text = "\n".join([f"ID:{f.id}|{f.name}|{f.price:,.0f}đ|{f.occasion}|{f.color_tone}|{f.meaning}" for f in flowers])
    system_prompt = SYSTEM_PROMPT_TEMPLATE.format(flower_catalog=catalog_text)
    ai_reply = call_gemini(system_prompt, [{"text": user_message or "Tư vấn hoa"}], max_tokens=512, temperature=0.35)
    if ai_reply:
        return ai_reply

    # 6. Fallback thông minh theo dữ liệu thật trong DB nếu mất mạng / quá tải
    norm = normalize_vi(user_message)
    if any(k in norm for k in ("giao hang", "giao hoa", "ship", "bao lau")):
        return "Smart Flower giao hoa hỏa tốc 60 phút nội thành, chụp ảnh trước khi gửi và bảo hành hoa tươi 3 ngày 🌸"
    if any(k in norm for k in ("dia chi", "o dau", "gio mo cua", "hotline")):
        return "Smart Flower có Cơ sở 1 tại Đường Z115, TP. Thái Nguyên và Cơ sở 2 tại 86 Nguyễn Trãi, Hà Nội (07:00 – 22:00). Hotline: 1900 6868 – 0988 123 456."
    scored = []
    for f in flowers:
        blob = normalize_vi(f"{f.name} {f.main_flowers} {f.color_tone} {f.occasion} {f.target_audience}")
        s = sum(3 for tok in norm.split() if len(tok) >= 2 and tok in blob)
        if "chia buon" in normalize_vi(f.occasion or "") and not any(k in norm for k in ("chia buon", "vieng", "tang le", "cuc trang")):
            s -= 10
        scored.append((s, f))
    scored.sort(key=lambda x: (-x[0], x[1].id))
    picks = [f for s, f in scored if s > 0][:2] or flowers[:2]
    ids_str = ", ".join(str(p.id) for p in picks)
    return f"Florist AI gợi ý bạn {picks[0].name}" + (f" và {picks[1].name}" if len(picks) > 1 else "") + f" — mang ý nghĩa \"{picks[0].meaning}\" 🌸\n\n[SUGGESTED_FLOWERS: {ids_str}]"
