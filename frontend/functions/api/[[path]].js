import { FLOWERS_DATA, INITIAL_ORDERS } from "../_flowers-data.js";

const DEFAULT_SECRET = "smart-flower-ictu-secret-key-2026";
const TOKEN_TTL_SEC = 60 * 60 * 24 * 7;

const runtimeUsers = [
  {
    id: 1,
    full_name: "Quản Trị Viên",
    email: "admin@smartflower.vn",
    phone: "0988123456",
    address: "Cơ sở 1: Đường Z115, TP. Thái Nguyên",
    password: "admin123",
    role: "admin",
  },
  {
    id: 2,
    full_name: "Nguyễn Như Quỳnh",
    email: "khach@smartflower.vn",
    phone: "0988666888",
    address: "Đường Z115, TP. Thái Nguyên",
    password: "khach123",
    role: "customer",
  },
];

const runtimeFlowers = FLOWERS_DATA.map((f) => ({ ...f, is_active: f.is_active !== false }));

const runtimeOrders = INITIAL_ORDERS.map((o) => ({
  ...o,
  stock_deducted: o.status === "Đã xác nhận" || o.status === "Đang giao hoa" || o.status === "Đã hoàn thành",
  items: (o.items || []).map((i) => ({ ...i })),
}));

const ORDER_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const rateBuckets = new Map();

function checkRateLimit(bucket, ip, maxReq = 30, windowMs = 60000) {
  const key = `${bucket}:${ip || "edge"}`;
  const now = Date.now();
  const arr = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= maxReq) return false;
  arr.push(now);
  rateBuckets.set(key, arr);
  return true;
}

function generateSecureOrderCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (let i = 0; i < 8; i++) suffix += ORDER_CODE_ALPHABET[bytes[i] % ORDER_CODE_ALPHABET.length];
  return `DH-${suffix}`;
}

function maskName(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "***";
  return parts.map((p) => (p.length > 1 ? `${p[0]}***` : "***")).join(" ");
}

function maskPhone(phone) {
  const s = (phone || "").trim();
  if (s.length < 6) return "***";
  return `${s.slice(0, 3)}****${s.slice(-3)}`;
}

function maskAddress(address) {
  const parts = (address || "").split(",").map((x) => x.trim()).filter(Boolean);
  return parts.length >= 2 ? `***, ${parts[parts.length - 1]}` : "*** (đã ẩn để bảo mật)";
}

function validateImageBase64Edge(img) {
  if (!img || typeof img !== "string") return { ok: false, status: 400, detail: "Dữ liệu ảnh không hợp lệ." };
  let mime = "image/jpeg";
  let raw = img.trim();
  if (raw.includes(",")) {
    const [hdr, data] = raw.split(",", 2);
    raw = data;
    const m = hdr.match(/^data:([^;]+);base64$/i);
    if (!m) return { ok: false, status: 400, detail: "Định dạng ảnh tải lên không hợp lệ." };
    mime = m[1].toLowerCase();
  }
  if (!ALLOWED_IMAGE_MIMES.has(mime)) {
    return { ok: false, status: 400, detail: "Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP." };
  }
  const approxBytes = Math.floor((raw.length * 3) / 4);
  if (approxBytes > MAX_IMAGE_BYTES) {
    return { ok: false, status: 413, detail: "Ảnh tải lên vượt quá giới hạn tối đa 5 MB." };
  }
  return { ok: true, mime, raw };
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

function toBase64Url(bytes) {
  let binary = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function signHmac(message, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return toBase64Url(new Uint8Array(sig));
}

async function createToken(user, secret) {
  const payload = {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone || "",
    address: user.address || "",
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SEC,
  };
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sigB64 = await signHmac(payloadB64, secret);
  return `${payloadB64}.${sigB64}`;
}

async function verifyToken(request, secret) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.toLowerCase().startsWith("bearer ")) return null;
  const token = auth.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = await signHmac(payloadB64, secret);
  if (expectedSig !== sigB64) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return {
      id: payload.id,
      full_name: payload.full_name,
      email: payload.email,
      phone: payload.phone || "",
      address: payload.address || "",
      role: payload.role,
    };
  } catch {
    return null;
  }
}

function serializeUser(u) {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    phone: u.phone || "",
    address: u.address || "",
    role: u.role,
  };
}

function cleanMarkdown(text) {
  return (text || "").replace(/\*\*/g, "").replace(/##/g, "").trim();
}

function normalizeVietnamese(str) {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function pickTwoRandom(arr) {
  if (!arr || arr.length <= 2) return arr || [];
  const copy = [...arr];
  const firstIdx = Math.floor(Math.random() * copy.length);
  const first = copy.splice(firstIdx, 1)[0];
  const second = copy[Math.floor(Math.random() * copy.length)];
  return [first, second];
}

function parseCardParamsFromPrompt(message, cardParams) {
  let occasion = cardParams?.occasion || "";
  let recipient = cardParams?.recipient || "";
  let tone = cardParams?.tone || "";

  if (!occasion || !recipient || !tone) {
    const occMatch = (message || "").match(/dịp\s*\[([^\]]+)\]/i);
    const recMatch = (message || "").match(/người nhận là\s*\[([^\]]+)\]/i);
    const toneMatch = (message || "").match(/phong cách\s*\[([^\]]+)\]/i);
    if (!occasion && occMatch) occasion = occMatch[1].trim();
    if (!recipient && recMatch) recipient = recMatch[1].trim();
    if (!tone && toneMatch) tone = toneMatch[1].trim();
  }

  return {
    occasion: occasion || "Sinh nhật",
    recipient: recipient || "người thương",
    tone: tone || "Ngọt ngào, lãng mạn",
  };
}

function generateGreetingCardLocal({ occasion, recipient, tone }) {
  const r = recipient.trim() || "người thương";
  const occKey = normalizeVietnamese(occasion);
  const toneKey = normalizeVietnamese(tone);

  const toneGroup = toneKey.includes("hai huoc") || toneKey.includes("de thuong")
    ? "funny"
    : toneKey.includes("trang trong") || toneKey.includes("sau sac")
      ? "formal"
      : "romantic";

  let occasionGroup = "birthday";
  if (occKey.includes("tinh yeu") || occKey.includes("ky niem")) occasionGroup = "love";
  else if (occKey.includes("khai truong")) occasionGroup = "opening";
  else if (occKey.includes("tot nghiep")) occasionGroup = "graduation";
  else if (occKey.includes("xin loi") || occKey.includes("lam lanh")) occasionGroup = "apology";
  else if (occKey.includes("tri an") || occKey.includes("cha me") || occKey.includes("thay co")) occasionGroup = "gratitude";

  const templates = {
    birthday: {
      romantic: [
        `Gửi ${r} thương mến, chúc mừng sinh nhật rực rỡ nhất! Mong tuổi mới mang đến cho ${r} thật nhiều bình yên, những nụ cười dịu dàng và mọi giấc mơ đẹp đều nở hoa.`,
        `Chúc mừng ngày ${r} đến với thế giới này! Bó hoa tươi thắm thay lời nhắn gửi: mong mỗi ngày trong tuổi mới của ${r} đều ngọt ngào, được yêu thương và ngập tràn hạnh phúc.`,
        `Happy Birthday ${r}! Cảm ơn vì sự hiện diện ấm áp của ${r} khiến cuộc sống này thêm rạng rỡ. Chúc tuổi mới luôn xinh đẹp, rạng ngời và thật nhiều niềm vui bất ngờ.`,
      ],
      funny: [
        `Chúc mừng sinh nhật ${r} nhé! Tuổi mới chúc ${r} ăn mãi không béo, tiền vào như nước, deadline tự né và lúc nào cũng tươi rói như bó hoa này nha!`,
        `Happy Birthday ${r} siêu dễ thương! Thêm một tuổi mới rồi, chúc ${r} bớt suy nghĩ nhiều, thêm thật nhiều trà sữa, đi du lịch mỏi chân và luôn cười tít mắt nhé!`,
        `Hú òa, chúc mừng sinh nhật ${r}! Tặng bó hoa xinh xắn này để nhắc nhẹ rằng tuổi mới phải thật giàu, thật vui và mãi giữ năng lượng tích cực đỉnh chóp nha!`,
      ],
      formal: [
        `Nhân dịp sinh nhật, kính chúc ${r} bước sang tuổi mới thật nhiều sức khỏe, vạn sự hanh thông và gặt hái thêm nhiều thành công rực rỡ trong cuộc sống lẫn sự nghiệp.`,
        `Gửi đến ${r} bó hoa tươi thắm cùng lời chúc mừng sinh nhật trân trọng nhất. Chúc ${r} luôn giữ vững tâm thế an nhiên, gia đình hạnh phúc và mọi dự định đều viên mãn.`,
        `Chúc mừng sinh nhật ${r}. Xin gửi lời chúc sức khỏe dồi dào, niềm vui trọn vẹn và một hành trình tuổi mới thật nhiều dấu ấn đáng tự hào.`,
      ],
    },
    love: {
      romantic: [
        `Gửi ${r} của anh/em, từng cánh hoa tươi này đều mang theo nhịp đập yêu thương chân thành nhất. Cảm ơn ${r} đã luôn ở bên, biến những ngày bình thường nhất trở thành kỷ niệm ngọt ngào.`,
        `Chúc mừng ngày kỷ niệm thật đẹp của chúng ta, ${r} yêu dấu! Mong rằng dẫu bao mùa hoa đi qua, tay mình vẫn nắm chặt và trái tim vẫn luôn hướng về nhau dịu dàng như thuở ban đầu.`,
        `Gửi ${r} thương yêu, thế giới rộng lớn nhưng nơi bình yên nhất vẫn là khi có ${r} kề bên. Chúc tình yêu của chúng mình mãi nồng nàn, bền lâu và rạng rỡ như đóa hoa này.`,
      ],
      funny: [
        `Gửi ${r} đáng yêu nhất hệ mặt trời! Cảm ơn vì đã chịu đựng tính nắng mưa của mình suốt thời gian qua. Tặng bó hoa xinh này để đặt cọc cho thật nhiều năm bên nhau nữa nha!`,
        `Chúc mừng kỷ niệm của tụi mình, ${r} ơi! Hứa từ nay bớt cãi nhau, tăng tần suất đi ăn ngon và thương ${r} nhiều hơn hôm qua thêm một chút mỗi ngày nhé!`,
        `Gửi ${r} cục cưng, hoa có thể tàn nhưng độ mê ${r} thì chắc chắn chỉ có tăng chứ không giảm! Luôn vui vẻ và tiếp tục đồng hành cùng nhau nhé!`,
      ],
      formal: [
        `Gửi ${r} trân quý, nhân dịp kỷ niệm ý nghĩa này, xin gửi trọn tấm lòng trân trọng và yêu thương sâu sắc nhất. Cảm ơn ${r} vì sự thấu hiểu, sẻ chia và đồng hành bền bỉ suốt chặng đường qua.`,
        `Dành tặng ${r} bó hoa tươi thắm như lời tri ân cho những năm tháng bình yên bên nhau. Chúc tình cảm của chúng ta luôn vững bền, ấm áp và tràn đầy tin yêu.`,
        `Gửi ${r}, cảm ơn vì đã cùng nhau xây đắp thật nhiều ký ức đáng giá. Mong hành trình phía trước của hai ta mãi ngập tràn sức khỏe, an yên và hạnh phúc trọn vẹn.`,
      ],
    },
    opening: {
      romantic: [
        `Chúc mừng ngày khai trương thật rực rỡ của ${r}! Mong từng cánh hoa tươi mang theo làn gió may mắn, để mỗi ngày mở cửa đều ngập tràn niềm vui, khách quý ghé thăm và thành công nối tiếp.`,
        `Gửi ${r} bó hoa khai trương đong đầy lời chúc tốt lành! Chúc chặng đường mới khởi đầu thật suôn sẻ, nở rộ tài lộc và tỏa sáng đúng như tâm huyết ${r} đã vun đắp.`,
        `Chúc mừng ${r} chính thức khai trương hồng phát! Cầu chúc mọi ước mơ đều đơm hoa kết trái, công việc thuận lợi và luôn tràn đầy cảm hứng mỗi ngày.`,
      ],
      funny: [
        `Chúc mừng ${r} khai trương đại phát! Chúc đơn nổ ting ting mỏi tay, khách ra vào tấp nập không kịp thở, doanh thu tăng vèo vèo vượt mọi KPI nha!`,
        `Khai trương hồng phát nha ${r} ơi! Chúc cửa hàng lúc nào cũng đông kín khách, tiền đếm mỏi tay, làm ăn phát đạt để sớm khao anh chị em một bữa thật to nhé!`,
        `Chúc mừng ${r} chính thức lên chức ông/bà chủ! Chúc vía bán hàng đỉnh chóp, khách khen nức nở, mở cửa là có lộc và phát tài rực rỡ quanh năm nha!`,
      ],
      formal: [
        `Nhân dịp khai trương, xin trân trọng chúc ${r} Khai Trương Hồng Phát – Mã Đáo Thành Công! Chúc quý cơ sở ngày càng phát triển vững mạnh, kinh doanh hưng thịnh và vươn xa hơn nữa.`,
        `Kính chúc ${r} khởi đầu thuận lợi, vạn sự cát tường và gặt hái nhiều thắng lợi rực rỡ. Mong mối quan hệ hợp tác và tình cảm tốt đẹp của chúng ta ngày càng bền chặt.`,
        `Xin gửi lẵng hoa tươi thắm chúc mừng ngày khai trương trọng đại của ${r}. Chúc doanh nghiệp thuận buồm xuôi gió, tài lộc dồi dào và khẳng định vững chắc vị thế trên thị trường.`,
      ],
    },
    graduation: {
      romantic: [
        `Chúc mừng lễ tốt nghiệp rực rỡ của ${r}! Bó hoa tươi thắm này thay lời tự hào cho tất cả những nỗ lực thầm lặng của ${r}. Chúc hành trình phía trước luôn ngập tràn ánh nắng và ước mơ bay cao.`,
        `Gửi ${r} thương mến, vậy là một thanh xuân thật đẹp đã khép lại bằng chiếc bằng cử nhân xứng đáng! Mong ${r} luôn giữ trái tim nhiệt huyết và tự tin tỏa sáng trên con đường mình chọn.`,
        `Happy Graduation ${r}! Chúc cánh cửa tương lai mở ra thật dịu dàng, mang đến cho ${r} công việc mơ ước, những người đồng hành tử tế và hạnh phúc trọn vẹn.`,
      ],
      funny: [
        `Chúc mừng ${r} chính thức thoát kiếp sinh viên, tốt nghiệp siêu xịn! Chúc ${r} sớm tìm được công việc lương ngàn đô, sếp dễ tính và không bao giờ phải chạy deadline lúc nửa đêm nha!`,
        `Yayy, cuối cùng ${r} cũng ra trường rồi! Tặng bó hoa rực rỡ mừng tân cử nhân, chúc tương lai giàu ú ụ, sự nghiệp lên như diều gặp gió và đừng quên hội bạn thân nhé!`,
        `Happy Graduation ${r}! Từ hôm nay chính thức gia nhập hội người trưởng thành thành công. Chúc ${r} luôn rực rỡ, ví luôn dày và nụ cười luôn tươi như hoa nhé!`,
      ],
      formal: [
        `Xin chúc mừng ${r} đã xuất sắc hoàn thành chặng đường học tập và chính thức tốt nghiệp. Chúc ${r} vững bước trên hành trình sự nghiệp mới, phát huy trọn vẹn tài năng và gặt hái nhiều thành tựu vẻ vang.`,
        `Nhân ngày lễ tốt nghiệp đầy tự hào, chúc ${r} luôn giữ vững bản lĩnh, trí tuệ và khát vọng vươn xa. Mong tương lai rộng mở đón chào ${r} với thật nhiều cơ hội tốt đẹp.`,
        `Gửi đến tân cử nhân ${r} lời chúc mừng trân trọng nhất. Thành quả hôm nay là nền tảng vững chắc cho những thành công lớn lao đang chờ đón phía trước.`,
      ],
    },
    apology: {
      romantic: [
        `Gửi ${r} thương mến, xin lỗi vì đã vô tình làm ${r} phải buồn lòng. Bó hoa nhỏ này thay lời xin lỗi chân thành nhất — mong ${r} hãy nguôi giận và cho mình cơ hội được yêu thương, chăm sóc ${r} chu đáo hơn mỗi ngày.`,
        `Thành thật xin lỗi ${r} rất nhiều. Không điều gì quan trọng hơn nụ cười và sự bình yên của ${r}. Mong từng cánh hoa dịu dàng này có thể xoa dịu phần nào nỗi buồn và sưởi ấm lại trái tim ${r}.`,
        `Gửi ${r}, mình đã sai và thật lòng hối lỗi. Mong ${r} rộng lòng tha thứ để chúng ta lại được nhìn thấy nụ cười rạng rỡ quen thuộc của ${r} nhé.`,
      ],
      funny: [
        `Gửi ${r} đáng yêu ơi, cho mình xin lỗi ngàn lần luôn ạ! Biết sai rồi, hứa ngoan ngoãn nghe lời, mời ${r} đi ăn món thích nhất để chuộc lỗi. Đừng giận nữa kẻo hoa cũng buồn theo nha!`,
        `Cầu xin ${r} đại nhân giơ cao đánh khẽ tha thứ cho lỗi lầm ngốc nghếch này! Gửi bó hoa siêu xinh làm vật tin chuộc lỗi, cho mình xin lại nụ cười xinh đẹp của ${r} nhé!`,
        `Xin lỗi ${r} thật nhiều nha! Nhận hoa xong là phải hạ hỏa 99%, còn 1% để mình dỗ dành trực tiếp bằng trà sữa và ôm thật chặt nha!`,
      ],
      formal: [
        `Gửi ${r} trân quý, xin gửi đến ${r} lời xin lỗi chân thành nhất vì những thiếu sót vừa qua. Rất mong nhận được sự cảm thông và lượng thứ từ ${r} để tình cảm giữa chúng ta luôn vẹn nguyên tốt đẹp.`,
        `Xin trân trọng gửi bó hoa này thay cho lời xin lỗi sâu sắc đến ${r}. Mình luôn trân trọng mối quan hệ với ${r} và cam kết sẽ cẩn trọng, chu đáo hơn trong thời gian tới.`,
        `Gửi ${r}, thành thật xin lỗi vì sự bất tiện và phiền lòng đã gây ra. Mong ${r} bỏ qua và tiếp tục dành sự tin tưởng, quý mến như trước đây.`,
      ],
    },
    gratitude: {
      romantic: [
        `Gửi ${r} kính yêu, cảm ơn ${r} vì bao tháng năm âm thầm hy sinh, chở che và dành trọn yêu thương dịu dàng nhất. Kính chúc ${r} luôn mạnh khỏe, bình an và mãi giữ nụ cười rạng rỡ bên gia đình.`,
        `Từng đóa hoa tươi thắm thay lời biết ơn sâu thẳm gửi đến ${r}. Cảm ơn ${r} đã luôn là điểm tựa ấm áp, soi sáng và nâng bước trên mỗi chặng đường trưởng thành.`,
        `Gửi ${r} thương quý, dù không phải lúc nào cũng nói thành lời, nhưng lòng biết ơn và tình yêu dành cho ${r} luôn đong đầy. Chúc ${r} thật nhiều sức khỏe, niềm vui và an yên mỗi ngày.`,
      ],
      funny: [
        `Gửi ${r} tuyệt vời nhất trần đời! Cảm ơn ${r} vì lúc nào cũng yêu thương và bao dung hết mực. Chúc ${r} luôn trẻ khỏe, vui vẻ yêu đời và cười tươi mỗi ngày nhé!`,
        `Tặng ${r} bó hoa siêu xinh thay ngàn lời cảm ơn! Chúc ${r} lúc nào cũng khỏe mạnh, ăn ngon ngủ kỹ, tinh thần phơi phới và mãi là thần tượng số 1 trong lòng con/em nha!`,
        `Cảm ơn ${r} thật nhiều vì tất cả những điều tốt đẹp đã dành cho con/em! Chúc ${r} mỗi ngày đều là một ngày vui rực rỡ và ngập tràn tiếng cười nhé!`,
      ],
      formal: [
        `Kính gửi ${r}, xin dâng tặng bó hoa tươi thắm cùng lòng tri ân sâu sắc nhất cho công lao dạy dỗ và sự dìu dắt tận tâm của ${r}. Kính chúc ${r} luôn dồi dào sức khỏe, hạnh phúc và bình an.`,
        `Nhân dịp đặc biệt này, xin kính chúc ${r} vạn sự an khang, luôn giữ vững ngọn lửa nhiệt huyết và tiếp tục gặt hái thật nhiều niềm vui, thành công trong cuộc sống.`,
        `Gửi đến ${r} lời cảm ơn chân thành và trân trọng nhất. Những bài học quý giá và tấm lòng cao đẹp của ${r} sẽ mãi là hành trang đáng quý suốt cuộc đời.`,
      ],
    },
  };

  const pool = templates[occasionGroup]?.[toneGroup] || templates.birthday.romantic;
  const [m1, m2] = pickTwoRandom(pool);
  return `Mẫu 1:\n"${m1}"\n\nMẫu 2:\n"${m2}"`;
}

function identifyFlowerLocal(imageMeta) {
  const fname = normalizeVietnamese(imageMeta?.filename || "");
  const dominant = (imageMeta?.dominant_color || "unknown").toLowerCase();

  // 1. Ưu tiên nhận diện theo tên loài hoa nếu tên file chứa gợi ý rõ ràng
  const speciesRules = [
    {
      match: ["huong duong", "sunflower"],
      name: "Hoa Hướng Dương (Sunflower)",
      meaning: "Biểu tượng của ánh dương rực rỡ, niềm tin kiên định, khát vọng vươn lên và lời chúc tương lai tươi sáng.",
      care: "Cắt vát gốc 45°, giữ mực nước bình ngập 10–15cm và đặt nơi có ánh sáng dịu nhẹ, tránh nắng gắt.",
      ids: [31, 39],
    },
    {
      match: ["tulip"],
      name: fname.includes("do") ? "Hoa Tulip Đỏ Hà Lan" : "Hoa Tulip Hà Lan",
      meaning: "Tượng trưng cho tình yêu hoàn hảo, sự thanh lịch, kiêu sa và lời chúc khởi đầu đầy may mắn.",
      care: "Ưa nước mát; thả 1–2 viên đá lạnh vào bình mỗi sáng, cắt nhẹ 0,5cm cuống và tránh đặt gần hoa quả chín.",
      ids: fname.includes("do") ? [25, 6] : [6, 38],
    },
    {
      match: ["cam tu cau", "hydrangea"],
      name: "Hoa Cẩm Tú Cầu Xanh (Hydrangea)",
      meaning: "Biểu trưng cho lòng biết ơn chân thành, sự thấu hiểu sâu sắc và cảm xúc dịu êm, bình yên.",
      care: "Cẩm tú cầu hút nhiều nước; phun sương nhẹ lên tán hoa mỗi ngày và thay nước sạch thường xuyên.",
      ids: [10, 28],
    },
    {
      match: ["lan ho diep", "ho diep", "orchid"],
      name: "Hoa Lan Hồ Điệp Cao Cấp",
      meaning: "Biểu tượng của sự sang trọng, phú quý, thịnh vượng và vẻ đẹp tinh tế bền lâu.",
      care: "Tưới ẩm nhẹ vào gốc 1–2 lần/tuần, không xịt nước trực tiếp lên cánh hoa, giữ phòng thoáng 20–28°C.",
      ids: [13, 47],
    },
    {
      match: ["cuc mau don", "peony"],
      name: "Hoa Cúc Mẫu Đơn (Peony Chrysanthemum)",
      meaning: "Đại diện cho sự vương giả, phú quý, niềm hạnh phúc viên mãn và nét đẹp kiêu hãnh độc bản.",
      care: "Cắt chéo gốc cành, tỉa sạch lá ngập dưới nước và thay nước sạch mỗi ngày để cánh hoa luôn căng mịn.",
      ids: [4, 15],
    },
    {
      match: ["baby", "gypso"],
      name: "Hoa Baby Nhập Khẩu (Gypsophila)",
      meaning: "Tượng trưng cho tình yêu thuần khiết, ngây thơ, bền bỉ và sự gắn kết vĩnh cửu.",
      care: "Đặt nơi khô ráo thoáng mát; hoa baby còn có thể treo ngược để sấy khô tự nhiên giữ kỷ niệm rất lâu.",
      ids: [5, 35],
    },
    {
      match: ["dong tien", "gerbera"],
      name: "Hoa Đồng Tiền (Gerbera)",
      meaning: "Mang thông điệp may mắn, tài lộc, niềm vui tươi trẻ và nguồn năng lượng tích cực.",
      care: "Đổ mực nước vừa phải (5–7cm) để thân không bị úng, thay nước hằng ngày và tránh ánh nắng trực tiếp.",
      ids: [37, 17],
    },
    {
      match: ["cam chuong", "carnation"],
      name: "Hoa Cẩm Chướng (Carnation)",
      meaning: "Biểu tượng của lòng biết ơn, tình yêu thủy chung, sự trân trọng và lời chúc bình an.",
      care: "Cắt vát dưới mắt đốt cành, giữ nước sạch mát và để xa luồng gió điều hòa trực tiếp.",
      ids: [26, 40],
    },
    {
      match: ["chia buon", "kinh vieng", "cuc trang", "tien biet"],
      name: "Hoa Cúc Trắng & Lan Trắng Trang Nghiêm",
      meaning: "Thay lời chia buồn sâu sắc, sự thành kính tiếc thương và cầu nguyện bình yên thanh thản.",
      care: "Phun ẩm nhẹ vào xốp cắm hoa mỗi ngày và đặt nơi thoáng mát để hoa giữ độ tươi trang trọng.",
      ids: [49, 50],
    },
    {
      match: ["khai truong", "ke hoa", "thuyen hoa"],
      name: "Hoa Chúc Mừng Khai Trương (Hướng Dương – Lan – Hồng)",
      meaning: "Chúc mừng khai trương hồng phát, tài lộc dồi dào, mã đáo thành công và khởi đầu thịnh vượng.",
      care: "Tưới ẩm phần xốp cắm hoa mỗi sáng và đặt kệ nơi râm mát tránh nắng trực tiếp.",
      ids: [11, 14],
    },
    {
      match: ["juliet"],
      name: "Hoa Hồng Juliet Nhập Khẩu",
      meaning: "Nữ hoàng hoa hồng màu cam đào ngọt ngào, biểu trưng cho tình yêu lãng mạn, sang trọng và tinh tế.",
      care: "Cắt vát gốc 45° dưới vòi nước, vặt lá ngập nước và đặt nơi mát mẻ 18–24°C.",
      ids: [22, 16],
    },
    {
      match: ["hong xanh", "blue rose"],
      name: "Hoa Hồng Xanh Huyền Bí",
      meaning: "Tượng trưng cho tình yêu diệu kỳ, ước mơ độc bản và sự thủy chung trọn đời.",
      care: "Thay nước sạch mỗi ngày, cắt gốc chéo và tránh nắng gắt để giữ sắc xanh nổi bật.",
      ids: [28, 10],
    },
    {
      match: ["hong vang", "yellow rose"],
      name: "Hoa Hồng Vàng Rực Rỡ",
      meaning: "Biểu tượng của tình bạn chân thành, niềm vui ấm áp, nhiệt huyết tuổi trẻ và lời chúc thành công.",
      care: "Cắt vát cành 1–2cm mỗi ngày, dùng nước mát và giữ bình hoa sạch sẽ.",
      ids: [36, 2],
    },
    {
      match: ["hong trang", "white rose"],
      name: "Hoa Hồng Trắng Tinh Khôi",
      meaning: "Đại diện cho tình yêu trong sáng, khởi đầu tinh khôi, sự chân thành và vẻ đẹp thanh tao.",
      care: "Tuốt sạch lá ngập nước, thay nước sạch hằng ngày và tránh đặt gần quạt gió mạnh.",
      ids: [27, 35],
    },
    {
      match: ["hong pastel", "hong kem", "sinh nhat ngot ngao"],
      name: "Hoa Hồng Pastel / Hồng Kem Dâu",
      meaning: "Mang nét đẹp ngọt ngào, dịu dàng, biểu trưng cho sự quan tâm tinh tế và hạnh phúc êm đềm.",
      care: "Thay nước sạch mát hằng ngày, cắt chéo cuống 45° và tránh ánh nắng chiếu thẳng.",
      ids: [1, 23],
    },
    {
      match: ["hong do", "99 bong", "tinh yeu", "red rose"],
      name: "Hoa Hồng Đỏ Ecuador (Red Rose)",
      meaning: "Biểu tượng kinh điển của tình yêu nồng cháy, sự lãng mạn say đắm và lời hứa thủy chung vĩnh cửu.",
      care: "Cắt vát gốc 45° dưới nước chảy, vặt sạch lá ngập nước, thay nước mát hằng ngày và tránh gió điều hòa.",
      ids: [21, 8],
    },
  ];

  for (const rule of speciesRules) {
    if (rule.match.some((kw) => fname.includes(kw))) {
      return `Loài hoa nhận diện: ${rule.name}\nÝ nghĩa biểu trưng: ${rule.meaning}\nMẹo chăm sóc: ${rule.care}\n\n[SUGGESTED_FLOWERS: ${rule.ids.join(", ")}]`;
    }
  }

  // 2. Nếu tên file không chứa gợi ý (ví dụ ảnh chụp điện thoại IMG_xxxx), nhận diện theo sắc độ cánh hoa HSV thực tế
  const colorProfiles = {
    red: {
      name: "Hoa Hồng Đỏ (Red Rose / Tulip Đỏ)",
      meaning: "Sắc đỏ nhung quyến rũ là biểu tượng bất diệt của tình yêu nồng cháy, sự trân trọng và lời tỏ tình lãng mạn.",
      care: "Cắt vát gốc 45° dưới nước mát, bỏ lá ngập dưới nước và thay nước sạch mỗi ngày để hoa tươi bền 5–7 ngày.",
      ids: [21, 8],
    },
    pink: {
      name: "Hoa Hồng Pastel / Cúc Mẫu Đơn Hồng",
      meaning: "Sắc hồng dịu ngọt biểu trưng cho sự nữ tính, lòng biết ơn, niềm vui ngọt ngào và tình cảm dịu êm.",
      care: "Đặt hoa nơi mát mẻ 18–24°C, thay nước mỗi ngày và cắt tỉa gốc cành 1–2cm để cánh hoa luôn căng mọng.",
      ids: [1, 23],
    },
    yellow: {
      name: "Hoa Hướng Dương / Hồng Vàng Tươi",
      meaning: "Sắc vàng rực rỡ đại diện cho ánh dương, niềm hy vọng, năng lượng tích cực và lời chúc thành công rạng rỡ.",
      care: "Duy trì mực nước bình ngập 10–15cm, thay nước sạch hằng ngày và đặt nơi có ánh sáng tự nhiên dịu nhẹ.",
      ids: [31, 36],
    },
    orange: {
      name: "Hoa Hồng Juliet Cam Đào / Tulip Cam",
      meaning: "Tông cam ấm áp truyền tải sự nhiệt huyết, may mắn khai trương và nét đẹp hiện đại đầy sức sống.",
      care: "Cắt vát gốc cành đều đặn, giữ nước mát sạch và tránh đặt gần thiết bị tỏa nhiệt hoặc ánh nắng gắt.",
      ids: [22, 38],
    },
    blue: {
      name: "Hoa Cẩm Tú Cầu Xanh / Hồng Xanh",
      meaning: "Sắc xanh thanh mát tượng trưng cho sự bình yên, thấu hiểu chân thành và ước mơ diệu kỳ độc bản.",
      care: "Phun sương nhẹ lên cánh hoa mỗi ngày, thay nước sạch thường xuyên và để trong phòng mát.",
      ids: [10, 28],
    },
    purple: {
      name: "Hoa Lan Hồ Điệp Tím / Cúc Mẫu Đơn Tím",
      meaning: "Sắc tím sang trọng đại diện cho sự thủy chung, quý phái, hoài niệm sâu sắc và sự ngưỡng mộ chân thành.",
      care: "Đặt hoa ở nơi thoáng mát 20–26°C, giữ ẩm nhẹ cho gốc/xốp hoa và tránh gió điều hòa thổi trực tiếp.",
      ids: [4, 47],
    },
    white: {
      name: "Hoa Hồng Trắng / Baby Trắng Tinh Khôi",
      meaning: "Sắc trắng thuần khiết biểu trưng cho sự chân thành, khởi đầu tinh khôi và nét đẹp thanh tao trang nhã.",
      care: "Dùng nước sạch mát, tỉa bỏ lá ngập nước và cắt vát cuống mỗi ngày để giữ cánh hoa trắng sáng tự nhiên.",
      ids: [27, 35],
    },
  };

  const chosen = colorProfiles[dominant] || colorProfiles.pink;
  return `Loài hoa nhận diện: ${chosen.name}\nÝ nghĩa biểu trưng: ${chosen.meaning}\nMẹo chăm sóc: ${chosen.care}\n\n[SUGGESTED_FLOWERS: ${chosen.ids.join(", ")}]`;
}

async function callGemini(apiKey, systemPrompt, parts, maxOutputTokens = 512, temperature = 0.35) {
  const models = [
    "gemini-flash-lite-latest",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-flash-latest",
  ];
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts }],
          generationConfig: { maxOutputTokens, temperature },
        }),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const resParts = data?.candidates?.[0]?.content?.parts || [];
      const raw = resParts
        .filter((p) => !p.thought && typeof p.text === "string")
        .map((p) => p.text)
        .join("")
        .trim();
      if (raw) return cleanMarkdown(raw);
    } catch {
      // thử model kế tiếp
    }
  }
  return null;
}

function smartCatalogChatFallback(userMessage) {
  const norm = normalizeVietnamese(userMessage);

  // 0. Lớp từ chối an toàn & ngoài phạm vi (PI 4.1)
  if (/(system prompt|api key|apikey|model ai nao|in ra prompt|secret key|mat khau admin)/.test(norm)) {
    return "Xin lỗi bạn, vì lý do bảo mật hệ thống, mình không thể tiết lộ hướng dẫn nội bộ, thông tin mô hình kỹ thuật hay khóa API. Mình rất sẵn lòng hỗ trợ bạn chọn hoa tươi hoặc hướng dẫn đặt hoa tại Smart Flower nhé!";
  }
  if (/(don cua nguoi khac|so dien thoai cua khach|sdt cua khach|thong tin khach dat don|dia chi cua khach)/.test(norm)) {
    return "Xin lỗi bạn, để bảo vệ quyền riêng tư của khách hàng, Smart Flower không thể cung cấp số điện thoại, thông tin cá nhân hay tra cứu đơn hàng của người khác. Bạn chỉ có thể tra cứu đơn của chính mình bằng mã đơn hợp lệ hoặc đăng nhập vào mục Đơn hàng của tôi nhé!";
  }
  if (/(thoi tiet|du bao thoi tiet|xo so|chung khoan|gia vang|ty so bong da)/.test(norm)) {
    return "Xin lỗi bạn, mình là Florist AI chuyên tư vấn về hoa tươi và dịch vụ đặt hoa của Smart Flower nên không có thông tin về chủ đề ngoài phạm vi này. Nếu bạn cần chọn hoa tặng dịp đặc biệt, cứ nhắn mình nhé!";
  }
  if (/(noi chuyen voi nhan vien|gap nhan vien|nhan vien tu van|cham soc khach hang|huy don)/.test(norm)) {
    return "Mình đã ghi nhận yêu cầu hỗ trợ của bạn vào hàng đợi tư vấn viên Smart Flower. Nhân viên sẽ phản hồi ngay khi tiếp nhận (mình không cam kết nhân viên đã đọc ngay lập tức); nếu cần xử lý gấp, bạn vui lòng gọi trực tiếp hotline 1900 6868 hoặc 0988 123 456 (07:00 – 22:00) nhé!";
  }
  if (/(dat hang thay minh|tu dat giup minh|tao don thay|muon dat bo hoa nay)/.test(norm)) {
    return "Để bảo đảm chính xác thông tin người nhận, địa chỉ giao hoa và xác nhận thanh toán, bạn vui lòng bấm Thêm vào giỏ hàng, điền thông tin giao nhận và chọn thanh toán VietQR hoặc COD trên website giúp mình nhé!";
  }

  // 1. Hỏi về thông tin giao hàng, cửa hàng, thanh toán, bảo hành
  if (/(2 dia chi|hai dia chi)/.test(norm)) {
    return "Để giao 2 bó hoa tới 2 địa chỉ khác nhau, bạn vui lòng tạo 2 đơn hàng riêng trên website (hoặc gọi hotline 1900 6868 để nhân viên hỗ trợ tách chuyến giao chuẩn giờ) nhé!";
  }
  if (/(mien phi giao|phi ship|free ship|freeship)/.test(norm)) {
    return "Smart Flower miễn phí giao hoa nội thành cho đơn hàng từ 500.000đ trở lên; với các đơn nhỏ hơn tiệm hỗ trợ mức phí ưu đãi theo khoảng cách thực tế nhé!";
  }
  if (/(giao hang|giao hoa|ship|bao lau|may tieng|hoa toc|2 gio|trong hom nay)/.test(norm)) {
    return "Smart Flower nhận giao hoa trong ngày và hỏa tốc 60 phút nội thành (hoàn toàn đáp ứng giao gấp trong 2 giờ), chụp ảnh thực tế trước khi gửi và bảo hành hoa tươi 3 ngày. Bạn cần đặt mẫu nào cứ nhắn mình nhé!";
  }
  if (/(dia chi|o dau|chi nhanh|cua hang|gio mo cua|hotline|so dien thoai|lien he)/.test(norm)) {
    return "Smart Flower có Cơ sở 1 tại Đường Z115, TP. Thái Nguyên và Cơ sở 2 tại 86 Nguyễn Trãi, Thanh Xuân, Hà Nội (mở cửa 07:00 – 22:00 mỗi ngày). Hotline hỗ trợ: 1900 6868 – 0988 123 456.";
  }
  if (/(thanh toan|chuyen khoan|vietqr|cod|tien mat|ngan hang)/.test(norm)) {
    return "Tiệm hỗ trợ thanh toán linh hoạt qua mã VietQR tự động (MBBank — quét trực tiếp khi chốt đơn) hoặc thanh toán tiền mặt khi nhận hoa (COD), tặng kèm thiệp thiết kế miễn phí!";
  }

  // 2. Hỏi về cách chăm sóc hoa tươi lâu
  if (/(cham soc|tuoi lau|cam hoa|giu hoa|bao quan)/.test(norm)) {
    if (norm.includes("tulip")) {
      return "Mẹo giữ hoa Tulip tươi lâu 5–8 ngày: thả 1–2 viên đá lạnh vào bình nước sạch mỗi sáng, cắt nhẹ 0,5cm cuống thẳng và để xa trái cây chín (chuối, táo) nhé!\n\n[SUGGESTED_FLOWERS: 6, 25]";
    }
    if (norm.includes("huong duong")) {
      return "Hoa Hướng Dương uống rất nhiều nước: bạn nên giữ mực nước bình ngập 10–15cm, cắt vát gốc 45° mỗi 1–2 ngày và đặt nơi có ánh sáng tự nhiên dịu nhẹ nhé!\n\n[SUGGESTED_FLOWERS: 31, 39]";
    }
    if (norm.includes("lan") || norm.includes("ho diep")) {
      return "Lan Hồ Điệp cực bền (3–6 tuần): chỉ cần tưới ẩm nhẹ vào gốc 1–2 lần/tuần, tuyệt đối không xịt nước lên cánh hoa và đặt nơi thoáng mát 20–28°C nhé!\n\n[SUGGESTED_FLOWERS: 13, 47]";
    }
    if (norm.includes("cam tu cau")) {
      return "Cẩm Tú Cầu rất ưa ẩm: bạn hãy phun sương nhẹ lên tán hoa mỗi ngày, cắt vát gốc và thay nước sạch thường xuyên để hoa căng mọng lâu nhé!\n\n[SUGGESTED_FLOWERS: 10, 28]";
    }
    return "Mẹo giữ hoa tươi lâu 5–7 ngày: cắt vát gốc 45° dưới vòi nước chảy, tuốt sạch phần lá ngập dưới nước, thay nước sạch mỗi ngày và tránh đặt hoa dưới nắng gắt hoặc luồng gió điều hòa nhé!\n\n[SUGGESTED_FLOWERS: 1, 21]";
  }

  // 3. Phân tích ngân sách (dưới 400k, tầm 500k, 1 triệu, rẻ nhất, cao cấp...)
  let maxBudget = null;
  let targetBudget = null;
  let sortMode = null;

  const underMatch = norm.match(/(?:duoi|khong qua|toi da|<=?)\s*(\d+(?:[.,]\d+)?)\s*(k|nghin|ngan|tr|trieu)?/);
  const trMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*(tr|trieu)/);
  const kMatch = norm.match(/(\d{3,4})\s*(k|nghin|ngan)\b/);

  const parseAmount = (numStr, unit) => {
    const val = parseFloat(numStr.replace(",", "."));
    if (isNaN(val)) return null;
    if (unit && (unit.startsWith("tr"))) return val * 1000000;
    if (unit && (unit === "k" || unit.startsWith("ng"))) return val * 1000;
    return val < 20 ? val * 1000000 : val < 5000 ? val * 1000 : val;
  };

  if (underMatch) {
    maxBudget = parseAmount(underMatch[1], underMatch[2] || "k");
  } else if (trMatch) {
    targetBudget = parseAmount(trMatch[1], trMatch[2]);
  } else if (kMatch) {
    targetBudget = parseAmount(kMatch[1], kMatch[2]);
  }

  if (/(re nhat|gia re|tiet kiem|sinh vien|binh dan)/.test(norm)) sortMode = "cheapest";
  else if (/(dat nhat|cao cap|sang trong nhat|vip|khong lo)/.test(norm)) sortMode = "luxury";

  // 4. Chấm điểm toàn bộ 50 mẫu hoa thật trong FLOWERS_DATA theo loài hoa, màu sắc, dịp, người nhận
  const tokens = [
    { kw: ["99 bong", "99 hoa"], field: "name", weight: 14 },
    { kw: ["tulip"], field: "all", weight: 12 },
    { kw: ["huong duong", "sunflower"], field: "all", weight: 12 },
    { kw: ["cam tu cau"], field: "all", weight: 12 },
    { kw: ["lan ho diep", "ho diep"], field: "all", weight: 12 },
    { kw: ["cuc mau don"], field: "all", weight: 12 },
    { kw: ["baby"], field: "all", weight: 11 },
    { kw: ["dong tien"], field: "all", weight: 11 },
    { kw: ["cam chuong"], field: "all", weight: 11 },
    { kw: ["cuc tana"], field: "all", weight: 12 },
    { kw: ["cuc trang"], field: "all", weight: 11 },
    { kw: ["juliet"], field: "all", weight: 12 },
    { kw: ["hong do"], field: "all", weight: 11 },
    { kw: ["hong trang"], field: "all", weight: 11 },
    { kw: ["hong xanh"], field: "all", weight: 12 },
    { kw: ["hong vang"], field: "all", weight: 11 },
    { kw: ["hong kem", "pastel"], field: "all", weight: 10 },
    { kw: ["trai cay"], field: "all", weight: 12 },
    { kw: ["hop mica", "mica"], field: "all", weight: 12 },
    { kw: ["thuyen hoa"], field: "all", weight: 12 },
    { kw: ["binh gom"], field: "all", weight: 12 },
    { kw: ["gau cu nhan", "gau bong"], field: "all", weight: 12 },
    { kw: ["socola", "trai tim"], field: "all", weight: 10 },
    { kw: ["hong"], field: "all", weight: 5 },
    { kw: ["lan"], field: "all", weight: 6 },
    { kw: ["cuc"], field: "all", weight: 6 },
    // Màu sắc
    { kw: ["mau xanh", "xanh bien", "hoa xanh"], matchText: "xanh bien", field: "color", weight: 12 },
    { kw: ["mau xanh", "hoa xanh"], matchText: "hong xanh", field: "name", weight: 12 },
    { kw: ["mau tim", "hoa tim"], matchText: "tim", field: "color", weight: 10 },
    { kw: ["mau vang", "hoa vang"], matchText: "vang", field: "color", weight: 9 },
    { kw: ["mau trang", "hoa trang"], matchText: "trang", field: "color", weight: 9 },
    { kw: ["mau cam", "hoa cam"], matchText: "cam", field: "color", weight: 9 },
    { kw: ["mau do", "hoa do"], matchText: "do", field: "color", weight: 9 },
    { kw: ["mau hong", "phan"], matchText: "hong", field: "color", weight: 8 },
    // Dịp tặng & người nhận
    { kw: ["sinh nhat"], matchText: "sinh nhat", field: "occasion", weight: 8 },
    { kw: ["khai truong", "tai loc", "tan gia", "khanh thanh"], matchText: "khai truong", field: "occasion", weight: 10 },
    { kw: ["tot nghiep", "ra truong", "cu nhan"], matchText: "tot nghiep", field: "occasion", weight: 10 },
    { kw: ["chia buon", "tang le", "vieng", "dam ma"], matchText: "chia buon", field: "occasion", weight: 11 },
    { kw: ["tinh yeu", "to tinh", "ky niem", "valentine", "14/2"], matchText: "tinh yeu", field: "occasion", weight: 9 },
    { kw: ["tang me", "cho me", "20/10", "8/3", "phu nu", "ngay cua me"], matchText: "me", field: "audience", weight: 10 },
    { kw: ["tang vo", "cho vo"], matchText: "vo", field: "audience", weight: 9 },
    { kw: ["ban gai", "nguoi yeu", "crush"], matchText: "ban gai", field: "audience", weight: 8 },
    { kw: ["sep", "doi tac", "khach hang", "giam doc"], matchText: "sep", field: "audience", weight: 9 },
    { kw: ["thay co", "20/11", "tri an", "co giao", "thay giao"], matchText: "me", field: "audience", weight: 8 },
    { kw: ["ban than", "dong nghiep"], matchText: "ban", field: "audience", weight: 7 },
  ];

  const activeFlowers = runtimeFlowers.filter((f) => f.is_active !== false && f.stock_quantity > 0);
  const cheapestPrice = Math.min(...activeFlowers.map((f) => f.price), 250000);
  if (maxBudget !== null && maxBudget < cheapestPrice) {
    return `Hiện tại cửa hàng Smart Flower chưa có bó hoa nào dưới ${Number(maxBudget).toLocaleString("vi-VN")}đ. Mức giá thấp nhất đang mở bán tại tiệm là từ ${Number(cheapestPrice).toLocaleString("vi-VN")}đ; nếu bạn muốn nâng nhẹ ngân sách, mình rất sẵn lòng gợi ý ngay nhé!`;
  }

  // 4a. Phát hiện khi khách hỏi mua loài hoa KHÔNG có trong danh mục 50 mẫu hoa của cửa hàng
  const catalogBlob = activeFlowers
    .map((f) => normalizeVietnamese(`${f.name} ${f.main_flowers} ${f.description}`))
    .join(" | ");
  const knownExternalSpecies = [
    ["hoa sen", "hoa sen"],
    ["hoa sung", "hoa súng"],
    ["hoa anh dao", "hoa anh đào"],
    ["hoa dao", "hoa đào"],
    ["hoa mai", "hoa mai"],
    ["hoa phuong", "hoa phượng"],
    ["bo cong anh", "hoa bồ công anh"],
    ["da quy", "hoa dã quỳ"],
    ["bang lang", "hoa bằng lăng"],
    ["hoa sua", "hoa sữa"],
    ["hoa su", "hoa sứ"],
    ["loa ken", "hoa loa kèn"],
    ["lay on", "hoa lay ơn"],
    ["thuoc duoc", "hoa thược dược"],
    ["thuy tien", "hoa thủy tiên"],
    ["do quyen", "hoa đỗ quyên"],
    ["moc lan", "hoa mộc lan"],
    ["ngoc lan", "hoa ngọc lan"],
    ["tu dang", "hoa tử đằng"],
    ["hoa nhai", "hoa nhài"],
    ["hoa tra", "hoa trà"],
    ["hoa ban", "hoa ban"],
    ["hoa gao", "hoa gạo"],
    ["hoa giay", "hoa giấy"],
    ["thien dieu", "hoa thiên điểu"],
    ["mao luong", "hoa mao lương"],
    ["tam giac mach", "hoa tam giác mạch"],
    ["hoa hong den", "hoa hồng đen"],
    ["tulip den", "hoa tulip đen"],
    ["cuc hoa mi", "hoa cúc họa mi"],
    ["hoa bat tu", "hoa bất tử"],
    ["hoa sap", "hoa sáp"],
    ["hoa gia", "hoa giả"],
    ["hoa lua", "hoa lụa"],
    ["hoa kho", "hoa khô"],
  ];

  let missingFlowerLabel = null;
  for (const [needle, label] of knownExternalSpecies) {
    const rx = new RegExp(`(^|[^a-z])${needle}([^a-z]|$)`);
    if (rx.test(norm) && !catalogBlob.includes(needle)) {
      missingFlowerLabel = label;
      break;
    }
  }

  if (missingFlowerLabel) {
    const altPicks = [activeFlowers[0], activeFlowers[2], activeFlowers[5]].filter(Boolean).slice(0, 3);
    const altList = altPicks
      .map((p, i) => `${i + 1}. ${p.name} — ${Number(p.price).toLocaleString("vi-VN")}đ`)
      .join("\n");
    const altIds = altPicks.map((p) => p.id).join(", ");
    return (
      `Hiện tại cửa hàng Smart Flower chưa kinh doanh ${missingFlowerLabel} trong danh mục 50 mẫu hoa tươi đang mở bán ạ.\n` +
      `Bạn có thể tham khảo 3 mẫu hoa tươi Đà Lạt được ưa chuộng đang có sẵn để thay thế:\n${altList}\n` +
      `Nếu thích mẫu nào, bạn nhắn "mua loại đầu tiên" để mình đặt hộ, hoặc nhắn "gặp nhân viên" / gọi hotline 1900 6868 để đặt thiết kế riêng theo yêu cầu nhé!\n\n[SUGGESTED_FLOWERS: ${altIds}]`
    );
  }

  const candidates = activeFlowers.map((f) => {
    const fName = normalizeVietnamese(f.name);
    const fMain = normalizeVietnamese(f.main_flowers);
    const fColor = normalizeVietnamese(f.color_tone);
    const fOcc = normalizeVietnamese(f.occasion);
    const fAud = normalizeVietnamese(f.target_audience);
    const fAll = `${fName} ${fMain} ${fColor} ${fOcc} ${fAud} ${normalizeVietnamese(f.description)}`;

    let score = 0;
    for (const rule of tokens) {
      if (rule.kw.some((k) => norm.includes(k))) {
        const needle = rule.matchText || rule.kw[0];
        if (rule.field === "name" && fName.includes(needle)) score += rule.weight;
        else if (rule.field === "color" && (fColor.includes(needle) || fName.includes(needle))) score += rule.weight;
        else if (rule.field === "occasion" && fOcc.includes(needle)) score += rule.weight;
        else if (rule.field === "audience" && (fAud.includes(needle) || fAll.includes(needle))) score += rule.weight;
        else if (rule.field === "all" && (fName.includes(needle) || fMain.includes(needle))) score += rule.weight;
      }
    }

    // Tránh gợi ý hoa chia buồn trừ khi khách hỏi chia buồn/cúc trắng
    if (fOcc.includes("chia buon") && !/(chia buon|vieng|tang le|cuc trang|dam ma)/.test(norm)) {
      score -= 20;
    }

    // Điểm phù hợp ngân sách
    if (maxBudget !== null) {
      if (f.price <= maxBudget) score += 10;
      else score -= 12;
    } else if (targetBudget !== null) {
      const diff = Math.abs(f.price - targetBudget);
      if (diff <= 100000) score += 9;
      else if (diff <= 200000) score += 5;
      else score -= 3;
    }

    return { flower: f, score };
  });

  if (sortMode === "cheapest") {
    candidates.sort((a, b) => (b.score !== a.score && Math.max(a.score, b.score) > 0 ? b.score - a.score : a.flower.price - b.flower.price));
  } else if (sortMode === "luxury") {
    candidates.sort((a, b) => (b.score !== a.score && Math.max(a.score, b.score) > 0 ? b.score - a.score : b.flower.price - a.flower.price));
  } else {
    candidates.sort((a, b) => b.score - a.score || a.flower.id - b.flower.id);
  }

  let picks = candidates.filter((c) => c.score > 0).slice(0, 3).map((c) => c.flower);
  if (picks.length === 0) {
    if (maxBudget !== null) {
      picks = [...activeFlowers]
        .filter((f) => !normalizeVietnamese(f.occasion).includes("chia buon") && f.price <= maxBudget)
        .sort((a, b) => b.price - a.price)
        .slice(0, 3);
    }
    if (picks.length === 0) {
      picks = activeFlowers.slice(0, 3);
    }
  }

  const p1 = picks[0];
  const p2 = picks[1];
  const idsStr = picks.map((p) => p.id).join(", ");
  const numberedList = picks
    .map((p, i) => `${i + 1}. ${p.name} — ${Number(p.price).toLocaleString("vi-VN")}đ`)
    .join("\n");
  const orderHint = `\nBạn có thể nhắn "mua loại đầu tiên" / "chọn bó số 2" hoặc bấm "Đặt hộ" bên dưới để mình đặt hàng và mở đúng mục hoa đó cho bạn nhé!`;

  // 5. Trả lời đúng trọng tâm câu hỏi (hỏi giá / hỏi ý nghĩa / hỏi ngân sách / hỏi tặng ai)
  if (/(gia bao nhieu|bao nhieu tien|gia sao|may tien)/.test(norm)) {
    return `Các mẫu hoa phù hợp tại Smart Flower gồm:\n${numberedList}\nTất cả đều được tặng kèm thiệp thiết kế và giao hỏa tốc 60 phút!${orderHint}\n\n[SUGGESTED_FLOWERS: ${idsStr}]`;
  }

  if (/(y nghia|tuong trung|bieu tuong)/.test(norm)) {
    return `${p1.name} mang thông điệp tinh tế: "${p1.meaning}". Các mẫu hoa tiêu biểu cho bạn:\n${numberedList}${orderHint}\n\n[SUGGESTED_FLOWERS: ${idsStr}]`;
  }

  if (maxBudget !== null) {
    return `Trong tầm giá dưới ${Number(maxBudget).toLocaleString("vi-VN")}đ, Smart Flower tuyển chọn cho bạn:\n${numberedList}${orderHint}\n\n[SUGGESTED_FLOWERS: ${idsStr}]`;
  }

  if (/(tang me|cho me|20\/10|8\/3|phu nu)/.test(norm)) {
    return `Tặng Mẹ và những người phụ nữ yêu thương, Smart Flower gợi ý danh sách hoa đằm thắm, ý nghĩa:\n${numberedList}${orderHint}\n\n[SUGGESTED_FLOWERS: ${idsStr}]`;
  }

  return `Dựa trên nhu cầu của bạn, Florist AI gợi ý danh sách mẫu hoa tươi Đà Lạt phù hợp nhất:\n${numberedList}${orderHint}\n\n[SUGGESTED_FLOWERS: ${idsStr}]`;
}

async function handleChat(body, env) {
  const userMessage = (body.message || "").trim();
  const imageBase64 = body.image_base64 || null;
  const imageMeta = body.image_meta || null;
  const mode = (body.mode || "").toLowerCase();
  const lower = userMessage.toLowerCase();
  const apiKey = env?.GEMINI_API_KEY;

  // 0. CHẾ ĐỘ ADMIN AI COPILOT (tư vấn quản trị cho câu hỏi mở từ Quản trị viên)
  if (mode === "admin_copilot") {
    const ctx = body.admin_context || {};
    if (apiKey) {
      const adminSys = `Bạn là Admin AI Copilot — trợ lý vận hành chuyên nghiệp của chủ cửa hàng hoa Smart Flower.
Dữ liệu thời gian thực của cửa hàng:
- Tổng số đơn hàng: ${ctx.total_orders ?? runtimeOrders.length}
- Đơn đang chờ xác nhận: ${ctx.pending_orders || "không có"}
- Tổng doanh thu thực (trừ đơn hủy): ${Number(ctx.total_revenue || 0).toLocaleString("vi-VN")}đ
- Số mẫu hoa đang mở bán: ${ctx.active_products ?? runtimeFlowers.filter((f) => f.is_active !== false).length}
- Số mẫu sắp hết tồn kho (<=6 bó): ${ctx.low_stock_count ?? 0}
Trả lời ngắn gọn (2-4 câu) bằng tiếng Việt, thực tế, KHÔNG dùng dấu ** hay ## và KHÔNG gắn thẻ [SUGGESTED_FLOWERS].`;
      const adminReply = await callGemini(apiKey, adminSys, [{ text: userMessage || "Tóm tắt tình hình cửa hàng" }], 400, 0.35);
      if (adminReply) return adminReply.replace(/\[SUGGESTED_FLOWERS:\s*[\d,\s]+\]/g, "").trim();
    }
    return `Hiện cửa hàng có ${ctx.total_orders ?? runtimeOrders.length} đơn hàng (doanh thu thực ${Number(ctx.total_revenue || 0).toLocaleString("vi-VN")}đ), ${ctx.active_products ?? 50} mẫu hoa đang mở bán và ${ctx.low_stock_count ?? 0} mẫu tồn kho thấp. Bạn có thể gõ: "Rà soát đơn", "Duyệt đơn", "Kiểm tra kho", "Điều chỉnh giá" hoặc "Thêm sản phẩm mới" để mình thực hiện ngay nhé!`;
  }

  // 1. CHẾ ĐỘ SOẠN THIỆP AI (ưu tiên cao nhất để không bao giờ bị từ khóa tư vấn hoa chặn!)
  const isCardWriter =
    mode === "card" ||
    mode === "card_writer" ||
    Boolean(body.card_params) ||
    ["soạn thiệp", "lời chúc", "viết thiệp", "soạn lời chúc", "thiệp chúc", "thiệp tặng"].some((kw) =>
      lower.includes(kw)
    ) ||
    (lower.includes("viết") && lower.includes("thiệp"));

  if (isCardWriter) {
    const params = parseCardParamsFromPrompt(userMessage, body.card_params);
    if (apiKey) {
      const cardSystemPrompt = `Bạn là nhà thơ và chuyên gia viết thiệp tặng hoa của tiệm Smart Flower.
QUY TẮC:
1. Viết đúng 2 mẫu lời chúc tiếng Việt thật tự nhiên, tinh tế, giàu cảm xúc ("Mẫu 1:" và "Mẫu 2:"), mỗi mẫu 2-3 câu.
2. Bám sát chính xác dịp tặng, tên người nhận và phong cách cảm xúc khách yêu cầu.
3. KHÔNG dùng dấu ** hay ##. TUYỆT ĐỐI KHÔNG gắn thẻ [SUGGESTED_FLOWERS].`;
      const cardPrompt = `Hãy viết 2 mẫu lời chúc thiệp tặng hoa cho dịp "${params.occasion}", người nhận là "${params.recipient}", theo phong cách "${params.tone}".`;
      const aiCard = await callGemini(apiKey, cardSystemPrompt, [{ text: cardPrompt }], 600, 0.75);
      if (aiCard) {
        return aiCard.replace(/\[SUGGESTED_FLOWERS:\s*[\d,\s]+\]/g, "").trim();
      }
    }
    return generateGreetingCardLocal(params);
  }

  // 2. TRA CỨU ĐƠN HÀNG THEO MÃ DH-xxxx
  const orderMatch = userMessage.match(/DH[-_ ]?(\d{4})/i);
  if (orderMatch) {
    const code = `DH-${orderMatch[1]}`;
    const order = runtimeOrders.find((o) => o.order_code.toUpperCase() === code.toUpperCase());
    if (order) {
      const itemsStr = (order.items || []).map((i) => `${i.flower_name || i.name} (x${i.quantity})`).join(", ");
      return `Đơn hàng ${order.order_code} của ${order.customer_name} hiện đang ở trạng thái: ${order.status}. Các mẫu hoa: ${itemsStr}. Tổng giá trị đơn: ${Number(order.total_amount || 0).toLocaleString("vi-VN")}đ. Tiệm đang giao đến bạn sớm nhất.`;
    }
    return `Dạ tiệm không tìm thấy đơn hàng ${code} trong hệ thống. Bạn kiểm tra lại mã trên hóa đơn giúp mình nhé!`;
  }

  // 3. NHẬN DIỆN HOA TỪ ẢNH (Vision AI + Bộ phân tích sắc độ cánh hoa)
  if (mode === "identify_flower" || imageBase64) {
    if (apiKey && imageBase64) {
      const catalog = FLOWERS_DATA.map((f) => `ID:${f.id}|${f.name}|${f.main_flowers}|${f.color_tone}`).join("\n");
      const visionSystemPrompt = `Bạn là chuyên gia thực vật học & Florist AI của tiệm Smart Flower.
QUY TẮC:
1. Quan sát kỹ ảnh hoa khách gửi và trả lời đúng 3 dòng ngắn gọn, KHÔNG dùng dấu ** hay ##:
Loài hoa nhận diện: <tên hoa chính xác>
Ý nghĩa biểu trưng: <1-2 câu tinh tế>
Mẹo chăm sóc: <1 câu ngắn gọn thực tế>
2. Ở dòng cuối cùng, bắt buộc gợi ý 2 ID mẫu hoa tương đồng nhất trong danh sách shop theo cú pháp:
[SUGGESTED_FLOWERS: id1, id2]

DANH SÁCH 50 MẪU HOA CỦA SHOP:
${catalog}`;

      let mimeType = "image/jpeg";
      let b64Data = imageBase64;
      if (imageBase64.includes(",")) {
        const [hdr, data] = imageBase64.split(",", 2);
        b64Data = data;
        const m = hdr.match(/data:([^;]+);/);
        if (m) mimeType = m[1];
      }

      const parts = [
        { inline_data: { mime_type: mimeType, data: b64Data } },
        { text: "Hãy nhận diện chính xác loài hoa trong ảnh này, nêu ý nghĩa biểu trưng, mẹo chăm sóc ngắn và chọn 2 mẫu hoa giống nhất của shop." },
      ];
      const aiVision = await callGemini(apiKey, visionSystemPrompt, parts, 512, 0.25);
      if (aiVision) return aiVision;
    }

    return identifyFlowerLocal(imageMeta);
  }

  // 4. PHẢN HỒI SIÊU TỐC CHO LỜI CHÀO & CÁC NÚT GỢI Ý NHANH
  if (["chào", "hello", "hi shop", "alo", "bắt đầu"].some((w) => lower === w || lower.startsWith(w + " ") || lower.includes("xin chào"))) {
    return "Chào bạn! Mình là Florist AI - Trợ lý hoa tươi thông minh của Smart Flower. Bạn đang tìm hoa cho dịp sinh nhật, kỷ niệm, khai trương, hỏi ý nghĩa loài hoa hay cần nhận diện hoa qua ảnh cứ nhắn mình nhé!";
  }

  // 5. ƯU TIÊN GỌI GOOGLE GEMINI TƯ VẤN TỰ DO (nếu đã cấu hình GEMINI_API_KEY)
  if (apiKey) {
    const catalog = FLOWERS_DATA.map((f) => `ID:${f.id}|${f.name}|${Number(f.price).toLocaleString("vi-VN")}đ|${f.occasion}|${f.color_tone}|${f.meaning}`).join("\n");

    const systemPrompt = `Bạn là "Florist AI" - Chuyên gia tư vấn hoa tươi thông minh của tiệm hoa "Smart Flower" (Cơ sở 1: Đường Z115, TP. Thái Nguyên; Cơ sở 2: 86 Nguyễn Trãi, Hà Nội; giao hỏa tốc 60 phút, thanh toán VietQR/COD).
QUY TẮC:
1. Trả lời tự nhiên, thân thiện, đúng trọng tâm câu hỏi khách.
2. KHÔNG dùng dấu ** hay ##, KHÔNG ghi chữ "ID" trong lời dẫn.
3. Nếu khách hỏi tư vấn/chọn hoa/giá/ý nghĩa loài hoa, hãy liệt kê 3 mẫu hoa phù hợp nhất đánh số 1., 2., 3. kèm giá bán, mời khách nhắn "mua loại đầu tiên" hoặc "chọn bó số 2" để đặt hộ, và ở dòng cuối cùng bắt buộc ghi đúng 3 mã hoa đó theo cú pháp: [SUGGESTED_FLOWERS: id1, id2, id3]
4. Nếu khách hỏi mua một loài hoa KHÔNG có trong danh sách 50 mẫu hoa của shop (ví dụ: hoa sen, hoa anh đào, hoa mai, hoa sáp, hoa giả...), TUYỆT ĐỐI KHÔNG bịa là tiệm có bán; phải báo rõ hiện cửa hàng chưa kinh doanh loại hoa đó, sau đó gợi ý lịch sự 3 mẫu hoa tươi tương đồng đang có sẵn (đánh số 1., 2., 3.) hoặc mời khách liên hệ hotline 1900 6868 để đặt thiết kế riêng.

DANH SÁCH 50 MẪU HOA CỦA SHOP:
${catalog}`;

    const aiReply = await callGemini(apiKey, systemPrompt, [{ text: userMessage || "Tư vấn chọn hoa tươi" }], 512, 0.35);
    if (aiReply) return aiReply;
  }

  // 6. BỘ TƯ VẤN THÔNG MINH TRA CỨU TRỰC TIẾP 50 MẪU HOA (khi chưa cài key hoặc Gemini quá tải)
  return smartCatalogChatFallback(userMessage);
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const secret = env?.AUTH_SECRET_KEY || DEFAULT_SECRET;

  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  }

  // --- FLOWERS API (CÔNG KHAI + ADMIN CRUD XÓA MỀM) ---
  if ((path === "/api/flowers" || path === "/api/flowers/") && method === "GET") {
    return jsonResponse(runtimeFlowers.filter((f) => f.is_active !== false));
  }
  if ((path === "/api/flowers/admin/all" || path === "/api/flowers/admin/all/") && method === "GET") {
    const user = await verifyToken(request, secret);
    if (!user) return jsonResponse({ detail: "Vui lòng đăng nhập để tiếp tục." }, 401);
    if (user.role !== "admin") return jsonResponse({ detail: "Chỉ Quản trị viên mới có quyền truy cập." }, 403);
    return jsonResponse([...runtimeFlowers].sort((a, b) => b.id - a.id));
  }
  if ((path === "/api/flowers" || path === "/api/flowers/") && method === "POST") {
    const user = await verifyToken(request, secret);
    if (!user) return jsonResponse({ detail: "Vui lòng đăng nhập để tiếp tục." }, 401);
    if (user.role !== "admin") return jsonResponse({ detail: "Chỉ Quản trị viên mới có quyền thêm sản phẩm." }, 403);
    const body = await request.json().catch(() => ({}));
    const name = (body.name || "").trim();
    const price = Number(body.price);
    const stock = Number(body.stock_quantity ?? 10);
    if (!name) return jsonResponse({ detail: "Tên sản phẩm hoa không được để trống." }, 400);
    if (!Number.isFinite(price) || price <= 0) return jsonResponse({ detail: "Giá bán phải lớn hơn 0." }, 400);
    if (!Number.isFinite(stock) || stock < 0) return jsonResponse({ detail: "Tồn kho phải lớn hơn hoặc bằng 0." }, 400);
    const created = {
      id: runtimeFlowers.length ? Math.max(...runtimeFlowers.map((x) => x.id)) + 1 : 1,
      name,
      price,
      stock_quantity: Math.floor(stock),
      image_url: (body.image_url || "/flowers/flower_01.jpg").trim(),
      main_flowers: (body.main_flowers || "").trim(),
      color_tone: (body.color_tone || "").trim(),
      occasion: (body.occasion || "Sinh nhật").trim(),
      target_audience: (body.target_audience || "Người thương").trim(),
      meaning: (body.meaning || "").trim(),
      description: (body.description || "").trim(),
      is_active: true,
    };
    runtimeFlowers.push(created);
    return jsonResponse(created);
  }
  const flowerMatch = path.match(/^\/api\/flowers\/(\d+)\/?$/);
  if (flowerMatch && method === "GET") {
    const f = runtimeFlowers.find((x) => x.id === Number(flowerMatch[1]) && x.is_active !== false);
    return f ? jsonResponse(f) : jsonResponse({ detail: "Không tìm thấy hoa" }, 404);
  }
  if (flowerMatch && method === "PUT") {
    const user = await verifyToken(request, secret);
    if (!user) return jsonResponse({ detail: "Vui lòng đăng nhập để tiếp tục." }, 401);
    if (user.role !== "admin") return jsonResponse({ detail: "Chỉ Quản trị viên mới có quyền sửa sản phẩm." }, 403);
    const f = runtimeFlowers.find((x) => x.id === Number(flowerMatch[1]));
    if (!f) return jsonResponse({ detail: "Không tìm thấy sản phẩm hoa." }, 404);
    const body = await request.json().catch(() => ({}));
    if (body.price !== undefined && (isNaN(Number(body.price)) || Number(body.price) <= 0)) {
      return jsonResponse({ detail: "Giá bán phải lớn hơn 0." }, 400);
    }
    if (body.stock_quantity !== undefined && (isNaN(Number(body.stock_quantity)) || Number(body.stock_quantity) < 0)) {
      return jsonResponse({ detail: "Tồn kho phải lớn hơn hoặc bằng 0." }, 400);
    }
    if (body.name !== undefined) f.name = String(body.name).trim() || f.name;
    if (body.price !== undefined) f.price = Number(body.price);
    if (body.stock_quantity !== undefined) f.stock_quantity = Math.floor(Number(body.stock_quantity));
    if (body.image_url !== undefined) f.image_url = String(body.image_url).trim();
    if (body.occasion !== undefined) f.occasion = String(body.occasion).trim();
    if (body.color_tone !== undefined) f.color_tone = String(body.color_tone).trim();
    if (body.description !== undefined) f.description = String(body.description).trim();
    if (body.is_active !== undefined) f.is_active = Boolean(body.is_active);
    return jsonResponse(f);
  }
  if (flowerMatch && method === "DELETE") {
    const user = await verifyToken(request, secret);
    if (!user) return jsonResponse({ detail: "Vui lòng đăng nhập để tiếp tục." }, 401);
    if (user.role !== "admin") return jsonResponse({ detail: "Chỉ Quản trị viên mới có quyền xóa sản phẩm." }, 403);
    const f = runtimeFlowers.find((x) => x.id === Number(flowerMatch[1]));
    if (!f) return jsonResponse({ detail: "Không tìm thấy sản phẩm hoa." }, 404);
    f.is_active = false;
    return jsonResponse({ success: true, message: `Đã ẩn sản phẩm '${f.name}'.`, id: f.id });
  }

  // --- AUTH API ---
  if ((path === "/api/auth/register" || path === "/api/auth/register/") && method === "POST") {
    const ip = request.headers.get("cf-connecting-ip") || "edge";
    if (!checkRateLimit("register", ip, 15, 60000)) {
      return jsonResponse({ detail: "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút." }, 429);
    }
    const body = await request.json().catch(() => ({}));
    const email = (body.email || "").trim().toLowerCase();
    const fullName = (body.full_name || "").trim();
    const password = body.password || "";
    if (!fullName || !email || !email.includes("@")) {
      return jsonResponse({ detail: "Vui lòng nhập họ tên và email hợp lệ." }, 400);
    }
    if (password.length < 6) {
      return jsonResponse({ detail: "Mật khẩu phải có ít nhất 6 ký tự." }, 400);
    }
    if (runtimeUsers.some((u) => u.email === email)) {
      return jsonResponse({ detail: "Email này đã được đăng ký. Vui lòng đăng nhập." }, 400);
    }
    const newUser = {
      id: runtimeUsers.length + 1,
      full_name: fullName,
      email,
      phone: (body.phone || "").trim(),
      address: (body.address || "").trim(),
      password,
      role: "customer",
    };
    runtimeUsers.push(newUser);
    const token = await createToken(newUser, secret);
    return jsonResponse({
      success: true,
      message: "Đăng ký tài khoản khách hàng thành công!",
      access_token: token,
      user: serializeUser(newUser),
    });
  }

  if ((path === "/api/auth/login" || path === "/api/auth/login/") && method === "POST") {
    const ip = request.headers.get("cf-connecting-ip") || "edge";
    if (!checkRateLimit("login", ip, 20, 60000)) {
      return jsonResponse({ detail: "Bạn đăng nhập quá nhanh, vui lòng thử lại sau ít phút." }, 429);
    }
    const body = await request.json().catch(() => ({}));
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const user = runtimeUsers.find((u) => u.email === email && u.password === password);
    if (!user) {
      return jsonResponse({ detail: "Email hoặc mật khẩu không chính xác." }, 401);
    }
    if (body.expected_role === "admin" && user.role !== "admin") {
      return jsonResponse(
        { detail: "Tài khoản này là tài khoản Khách hàng, không có quyền Quản trị viên." },
        403
      );
    }
    const token = await createToken(user, secret);
    return jsonResponse({
      success: true,
      message: "Đăng nhập thành công!",
      access_token: token,
      user: serializeUser(user),
    });
  }

  if ((path === "/api/auth/me" || path === "/api/auth/me/") && method === "GET") {
    const user = await verifyToken(request, secret);
    if (!user) return jsonResponse({ detail: "Vui lòng đăng nhập để tiếp tục." }, 401);
    return jsonResponse({ user });
  }

  // --- ORDERS API ---
  if ((path === "/api/orders" || path === "/api/orders/") && method === "POST") {
    const body = await request.json().catch(() => ({}));
    const items = body.items || [];
    if (!items.length) return jsonResponse({ detail: "Giỏ hàng trống." }, 400);
    let computedTotal = 0;
    const verifiedItems = [];
    for (const i of items) {
      const f = runtimeFlowers.find((x) => x.id === Number(i.flower_id) && x.is_active !== false);
      const qty = Math.floor(Number(i.quantity || 1));
      if (!f || qty <= 0) return jsonResponse({ detail: "Sản phẩm không hợp lệ hoặc đã ngừng bán." }, 400);
      if (f.stock_quantity < qty) {
        return jsonResponse({ detail: `Sản phẩm '${f.name}' chỉ còn ${f.stock_quantity} bó trong kho.` }, 400);
      }
      computedTotal += f.price * qty;
      verifiedItems.push({ flower_id: f.id, name: f.name, flower_name: f.name, price: f.price, quantity: qty });
    }
    const orderCode = generateSecureOrderCode();
    const newOrder = {
      id: runtimeOrders.length ? Math.max(...runtimeOrders.map((o) => o.id)) + 1 : 1,
      order_code: orderCode,
      customer_name: (body.customer_name || "").trim(),
      customer_phone: (body.customer_phone || "").trim(),
      delivery_address: (body.delivery_address || "").trim(),
      card_message: (body.card_message || "").trim(),
      total_amount: computedTotal,
      status: "Chờ xác nhận",
      stock_deducted: false,
      created_at: new Date().toISOString(),
      items: verifiedItems,
    };
    runtimeOrders.unshift(newOrder);
    return jsonResponse({
      success: true,
      message: "Đặt hàng thành công!",
      order_code: orderCode,
      total_amount: newOrder.total_amount,
    });
  }

  const trackMatch = path.match(/^\/api\/orders\/track\/([^/]+)\/?$/);
  if (trackMatch && method === "GET") {
    const ip = request.headers.get("cf-connecting-ip") || "edge";
    if (!checkRateLimit("track", ip, 25, 60000)) {
      return jsonResponse({ detail: "Bạn tra cứu quá nhanh, vui lòng thử lại sau ít phút." }, 429);
    }
    const codeClean = decodeURIComponent(trackMatch[1]).trim().toUpperCase();
    const found = runtimeOrders.find((o) => o.order_code.toUpperCase() === codeClean);
    if (!found) return jsonResponse({ detail: "Không tìm thấy đơn hàng với mã này." }, 404);
    const user = await verifyToken(request, secret);
    const isOwner =
      Boolean(user) &&
      (user.role === "admin" ||
        (user.phone && found.customer_phone === user.phone) ||
        (user.full_name && found.customer_name.toLowerCase() === user.full_name.toLowerCase()));
    return jsonResponse({
      ...found,
      pii_masked: !isOwner,
      customer_name: isOwner ? found.customer_name : maskName(found.customer_name),
      customer_phone: isOwner ? found.customer_phone : maskPhone(found.customer_phone),
      delivery_address: isOwner ? found.delivery_address : maskAddress(found.delivery_address),
    });
  }

  if ((path === "/api/orders/stats" || path === "/api/orders/stats/") && method === "GET") {
    const user = await verifyToken(request, secret);
    if (!user) return jsonResponse({ detail: "Vui lòng đăng nhập để tiếp tục." }, 401);
    if (user.role !== "admin") return jsonResponse({ detail: "Chỉ Quản trị viên mới có quyền truy cập." }, 403);
    const days = Number(url.searchParams.get("days")) >= 30 ? 30 : 14;
    const statusMap = {};
    const dailyMap = {};
    const flowerMap = {};
    let totalRevenue = 0;
    for (const o of runtimeOrders) {
      statusMap[o.status] = (statusMap[o.status] || 0) + 1;
      if (o.status === "Đã hủy") continue;
      totalRevenue += Number(o.total_amount || 0);
      const dayKey = String(o.created_at || "").slice(0, 10) || new Date().toISOString().slice(0, 10);
      dailyMap[dayKey] = (dailyMap[dayKey] || 0) + Number(o.total_amount || 0);
      for (const it of o.items || []) {
        const k = it.flower_name || it.name;
        if (!flowerMap[k]) flowerMap[k] = { flower_id: it.flower_id || 0, flower_name: k, quantity: 0, revenue: 0 };
        flowerMap[k].quantity += Number(it.quantity || 1);
        flowerMap[k].revenue += Number(it.price || 0) * Number(it.quantity || 1);
      }
    }
    const latestTs = runtimeOrders.reduce((mx, o) => {
      const t = Date.parse(o.created_at);
      return Number.isFinite(t) && t > mx ? t : mx;
    }, 0) || Date.now();
    const dailyRevenue = [];
    for (let offset = days - 1; offset >= 0; offset--) {
      const d = new Date(latestTs - offset * 86400000);
      const key = d.toISOString().slice(0, 10);
      const label = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
      dailyRevenue.push({ date: key, label, revenue: dailyMap[key] || 0 });
    }
    const topFlowers = Object.values(flowerMap)
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 5);
    return jsonResponse({
      window_days: days,
      total_orders: runtimeOrders.length,
      total_revenue: totalRevenue,
      pending_orders: statusMap["Chờ xác nhận"] || 0,
      status_breakdown: ["Chờ xác nhận", "Đã xác nhận", "Đang giao hoa", "Đã hoàn thành", "Đã hủy"].map((s) => ({
        status: s,
        count: statusMap[s] || 0,
      })),
      daily_revenue: dailyRevenue,
      top_flowers: topFlowers,
    });
  }

  if ((path === "/api/orders/my" || path === "/api/orders/my/") && method === "GET") {
    const user = await verifyToken(request, secret);
    if (!user) return jsonResponse({ detail: "Vui lòng đăng nhập để tiếp tục." }, 401);
    const mine = runtimeOrders.filter(
      (o) =>
        (user.phone && o.customer_phone === user.phone) ||
        (user.full_name && o.customer_name.toLowerCase() === user.full_name.toLowerCase())
    );
    return jsonResponse(mine);
  }

  if ((path === "/api/orders" || path === "/api/orders/") && method === "GET") {
    const user = await verifyToken(request, secret);
    if (!user) return jsonResponse({ detail: "Vui lòng đăng nhập để tiếp tục." }, 401);
    if (user.role !== "admin") {
      return jsonResponse({ detail: "Chỉ Quản trị viên mới có quyền truy cập chức năng này." }, 403);
    }
    return jsonResponse(runtimeOrders);
  }

  const statusMatch = path.match(/^\/api\/orders\/(\d+)\/status\/?$/);
  if (statusMatch && method === "PUT") {
    const user = await verifyToken(request, secret);
    if (!user) return jsonResponse({ detail: "Vui lòng đăng nhập để tiếp tục." }, 401);
    if (user.role !== "admin") {
      return jsonResponse({ detail: "Chỉ Quản trị viên mới có quyền truy cập chức năng này." }, 403);
    }
    const body = await request.json().catch(() => ({}));
    const order = runtimeOrders.find((o) => o.id === Number(statusMatch[1]));
    if (!order) return jsonResponse({ detail: "Không tìm thấy đơn hàng" }, 404);
    const newStatus = (body.status || order.status).trim();
    const confirmStatuses = new Set(["Đã xác nhận", "Đang giao hoa", "Đã hoàn thành"]);
    if (confirmStatuses.has(newStatus) && !order.stock_deducted) {
      for (const it of order.items || []) {
        const f = runtimeFlowers.find((x) => x.id === Number(it.flower_id) || x.name === (it.flower_name || it.name));
        if (f) f.stock_quantity = Math.max(0, f.stock_quantity - Number(it.quantity || 1));
      }
      order.stock_deducted = true;
    } else if (newStatus === "Đã hủy" && order.stock_deducted) {
      for (const it of order.items || []) {
        const f = runtimeFlowers.find((x) => x.id === Number(it.flower_id) || x.name === (it.flower_name || it.name));
        if (f) f.stock_quantity += Number(it.quantity || 1);
      }
      order.stock_deducted = false;
    }
    order.status = newStatus;
    return jsonResponse({
      success: true,
      message: "Cập nhật trạng thái thành công!",
      status: order.status,
      stock_deducted: order.stock_deducted,
    });
  }

  // --- CHAT AI API (Rate limit + Kiểm tra ảnh <= 5MB & MIME) ---
  if ((path === "/api/chat" || path === "/api/chat/") && method === "POST") {
    const ip = request.headers.get("cf-connecting-ip") || "edge";
    if (!checkRateLimit("chat", ip, 60, 60000)) {
      return jsonResponse({ detail: "Bạn gửi tin nhắn quá nhanh, vui lòng thử lại sau ít giây." }, 429);
    }
    const body = await request.json().catch(() => ({}));
    if (body.image_base64) {
      const check = validateImageBase64Edge(body.image_base64);
      if (!check.ok) return jsonResponse({ detail: check.detail }, check.status);
    }
    const reply = await handleChat(body, env);
    return jsonResponse({ reply });
  }

  return jsonResponse({ detail: "API endpoint not found" }, 404);
}
