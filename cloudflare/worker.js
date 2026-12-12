import { FLOWERS_DATA, INITIAL_ORDERS } from "./flowers-data.js";

const DEFAULT_SECRET = "smart-flower-ictu-secret-key-2026";
const TOKEN_TTL_SEC = 60 * 60 * 24 * 7;

// In-memory store trên Worker instance (khởi tạo từ dữ liệu thật của shop)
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

const runtimeOrders = INITIAL_ORDERS.map((o) => ({
  ...o,
  items: (o.items || []).map((i) => ({ ...i })),
}));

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

async function callGemini(apiKey, systemPrompt, parts, maxOutputTokens = 240, temperature = 0.35) {
  const models = ["gemini-2.5-flash-lite", "gemini-2.0-flash"];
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
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (raw) return cleanMarkdown(raw);
    } catch {
      // thử model kế tiếp
    }
  }
  return null;
}

async function handleChat(body, env) {
  const userMessage = (body.message || "").trim();
  const imageBase64 = body.image_base64 || null;
  const imageMeta = body.image_meta || null;
  const mode = (body.mode || "").toLowerCase();
  const lower = userMessage.toLowerCase();
  const apiKey = env?.GEMINI_API_KEY;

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
      const aiCard = await callGemini(apiKey, cardSystemPrompt, [{ text: cardPrompt }], 420, 0.75);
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
      const aiVision = await callGemini(apiKey, visionSystemPrompt, parts, 320, 0.25);
      if (aiVision) return aiVision;
    }

    return identifyFlowerLocal(imageMeta);
  }

  // 4. PHẢN HỒI SIÊU TỐC CHO CHAT TƯ VẤN HOA THƯỜNG GẶP
  if (["chào", "hello", "hi shop", "alo", "bắt đầu"].some((w) => lower.includes(w))) {
    return "Chào bạn! Mình là Florist AI - Trợ lý hoa tươi thông minh của Smart Flower. Bạn đang tìm hoa cho dịp sinh nhật, kỷ niệm, khai trương hay cần nhận diện hoa cứ nhắn mình nhé!";
  }
  if (lower.includes("sinh nhật") && (lower.includes("bạn gái") || lower.includes("người yêu") || lower.includes("500"))) {
    return "Gợi ý bạn bó hoa hồng pastel dịu dàng hoặc tulip ngọt ngào, tượng trưng cho tình yêu chân thành và nét đẹp rạng rỡ.\n\n[SUGGESTED_FLOWERS: 1, 6]";
  }
  if (lower.includes("khai trương") || lower.includes("tài lộc")) {
    return "Chúc mừng ngày khai trương hồng phát! Kệ hoa hướng dương rực rỡ kết hợp lan hồ điệp mang thông điệp thịnh vượng và may mắn tài lộc.\n\n[SUGGESTED_FLOWERS: 11, 14]";
  }
  if (lower.includes("tốt nghiệp")) {
    return "Chúc mừng lễ tốt nghiệp rực rỡ! Bó hoa hướng dương ngập tràn ánh dương và hy vọng tương lai là món quà ý nghĩa nhất.\n\n[SUGGESTED_FLOWERS: 31, 39]";
  }
  if (lower.includes("chia buồn") || lower.includes("viếng")) {
    return "Smart Flower xin gửi lời chia buồn sâu sắc. Kệ hoa lan trắng trang nghiêm, thanh khiết sẽ thay lời tiễn biệt và tiếc thương vô hạn.\n\n[SUGGESTED_FLOWERS: 49, 42]";
  }
  if (lower.includes("tình yêu") || lower.includes("tỏ tình") || lower.includes("kỷ niệm") || lower.includes("hồng đỏ")) {
    return "Gợi ý bạn bó hoa hồng đỏ Ecuador quyến rũ hoặc hồng Juliet cam đào lãng mạn, gửi trọn nhịp đập yêu thương chân thành nhất.\n\n[SUGGESTED_FLOWERS: 21, 22]";
  }

  // 5. GỌI GEMINI TƯ VẤN TỰ DO (nếu có API key)
  if (apiKey) {
    const catalog = FLOWERS_DATA.slice(0, 40)
      .map((f) => `ID:${f.id}|${f.name}|${f.occasion}|${f.meaning}`)
      .join("\n");

    const systemPrompt = `Bạn là "Florist AI" - Chuyên gia tư vấn hoa tươi của tiệm hoa "Smart Flower".
QUY TẮC:
1. Trả lời ngắn gọn (1-2 câu, dưới 45 từ), ngọt ngào, tinh tế, sang trọng.
2. KHÔNG dùng dấu ** hay ##, KHÔNG ghi ID hay giá tiền trong lời dẫn.
3. Ở dòng cuối cùng bắt buộc ghi: [SUGGESTED_FLOWERS: id1, id2]

DANH SÁCH HOA CỦA SHOP:
${catalog}`;

    const aiReply = await callGemini(apiKey, systemPrompt, [{ text: userMessage || "Tư vấn chọn hoa tươi" }], 180, 0.35);
    if (aiReply) return aiReply;
  }

  return "Smart Flower xin gợi ý bạn những bó hoa tươi Đà Lạt tinh tuyển được yêu thích nhất hôm nay tại tiệm.\n\n[SUGGESTED_FLOWERS: 1, 3]";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();
    const secret = env.AUTH_SECRET_KEY || DEFAULT_SECRET;

    if (method === "OPTIONS" && path.startsWith("/api/")) {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
        },
      });
    }

    // --- FLOWERS API ---
    if ((path === "/api/flowers" || path === "/api/flowers/") && method === "GET") {
      return jsonResponse(FLOWERS_DATA);
    }
    const flowerMatch = path.match(/^\/api\/flowers\/(\d+)\/?$/);
    if (flowerMatch && method === "GET") {
      const f = FLOWERS_DATA.find((x) => x.id === Number(flowerMatch[1]));
      return f ? jsonResponse(f) : jsonResponse({ detail: "Không tìm thấy hoa" }, 404);
    }

    // --- AUTH API ---
    if (path === "/api/auth/register" && method === "POST") {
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

    if (path === "/api/auth/login" && method === "POST") {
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

    if (path === "/api/auth/me" && method === "GET") {
      const user = await verifyToken(request, secret);
      if (!user) return jsonResponse({ detail: "Vui lòng đăng nhập để tiếp tục." }, 401);
      return jsonResponse({ user });
    }

    // --- ORDERS API ---
    if ((path === "/api/orders" || path === "/api/orders/") && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const orderCode = `DH-${Math.floor(1000 + Math.random() * 9000)}`;
      const newOrder = {
        id: runtimeOrders.length ? Math.max(...runtimeOrders.map((o) => o.id)) + 1 : 1,
        order_code: orderCode,
        customer_name: body.customer_name || "",
        customer_phone: body.customer_phone || "",
        delivery_address: body.delivery_address || "",
        card_message: body.card_message || "",
        total_amount: Number(body.total_amount || 0),
        status: "Chờ xác nhận",
        created_at: new Date().toISOString(),
        items: (body.items || []).map((i) => ({
          name: i.flower_name || i.name,
          flower_name: i.flower_name || i.name,
          price: Number(i.price || 0),
          quantity: Number(i.quantity || 1),
        })),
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
      const codeClean = decodeURIComponent(trackMatch[1]).trim().toUpperCase();
      const found = runtimeOrders.find((o) => o.order_code.toUpperCase().includes(codeClean));
      if (!found) return jsonResponse({ detail: "Không tìm thấy đơn hàng với mã này." }, 404);
      return jsonResponse(found);
    }

    if (path === "/api/orders/my" && method === "GET") {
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
      order.status = body.status || order.status;
      return jsonResponse({ success: true, message: "Cập nhật trạng thái thành công!", status: order.status });
    }

    // --- CHAT AI API ---
    if ((path === "/api/chat" || path === "/api/chat/") && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const reply = await handleChat(body, env);
      return jsonResponse({ reply });
    }

    // --- STATIC FRONTEND ASSETS (React / Vite dist) ---
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Smart Flower Worker is running.", { status: 200 });
  },
};
