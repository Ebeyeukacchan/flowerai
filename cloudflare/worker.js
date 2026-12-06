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

async function handleChat(body, env) {
  const userMessage = (body.message || "").trim();
  const imageBase64 = body.image_base64 || null;
  const lower = userMessage.toLowerCase();

  // 1. Tra cứu đơn hàng nhanh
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

  // 2. Phản hồi nhanh cho các tình huống phổ biến
  if (!imageBase64) {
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
      return "Chúc mừng lễ tốt nghiệp rực rỡ! Bó hoa hướng dương ngập tràn ánh dương và hy vọng tương lai là món quà ý nghĩa nhất.\n\n[SUGGESTED_FLOWERS: 31, 32]";
    }
    if (lower.includes("chia buồn") || lower.includes("viếng")) {
      return "Smart Flower xin gửi lời chia buồn sâu sắc. Kệ hoa lan trắng trang nghiêm, thanh khiết sẽ thay lời tiễn biệt và tiếc thương vô hạn.\n\n[SUGGESTED_FLOWERS: 41, 42]";
    }
  }

  // 3. Nếu đã cấu hình GEMINI_API_KEY trên Cloudflare Secrets -> gọi trực tiếp Gemini REST API
  const apiKey = env.GEMINI_API_KEY;
  if (apiKey) {
    const catalog = FLOWERS_DATA.slice(0, 35)
      .map((f) => `ID:${f.id}|${f.name}|${f.occasion}|${f.meaning}`)
      .join("\n");

    const systemPrompt = `Bạn là "Florist AI" - Chuyên gia tư vấn hoa tươi của tiệm hoa "Smart Flower".
QUY TẮC:
1. Trả lời ngắn gọn (1-2 câu, dưới 45 từ), ngọt ngào, tinh tế, sang trọng.
2. KHÔNG dùng dấu ** hay ##, KHÔNG ghi ID hay giá tiền trong lời dẫn.
3. Ở dòng cuối cùng bắt buộc ghi: [SUGGESTED_FLOWERS: id1, id2]

DANH SÁCH HOA CỦA SHOP:
${catalog}`;

    const parts = [];
    if (imageBase64) {
      let mimeType = "image/jpeg";
      let b64Data = imageBase64;
      if (imageBase64.includes(",")) {
        const [hdr, data] = imageBase64.split(",", 2);
        b64Data = data;
        const m = hdr.match(/data:([^;]+);/);
        if (m) mimeType = m[1];
      }
      parts.push({ inline_data: { mime_type: mimeType, data: b64Data } });
      parts.push({
        text: userMessage || "Hãy nhận diện bông hoa trong ảnh này là hoa gì, ý nghĩa cảm xúc ngắn gọn và gợi ý 1-2 mẫu hoa tương tự của shop.",
      });
    } else {
      parts.push({ text: userMessage || "Tư vấn chọn hoa tươi" });
    }

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts }],
          generationConfig: { maxOutputTokens: 160, temperature: 0.3 },
        }),
      });
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (raw) return cleanMarkdown(raw);
    } catch {
      // fallback bên dưới
    }
  }

  // 4. Fallback thông minh khi chưa cấu hình API key
  if (lower.includes("viết") && lower.includes("thiệp")) {
    return "Chúc bạn luôn rạng rỡ, bình an và ngập tràn hạnh phúc trong ngày thật đặc biệt này. Từng cánh hoa tươi thắm gửi trọn yêu thương chân thành nhất đến bạn!";
  }
  if (imageBase64) {
    return "Đóa hoa mang vẻ đẹp thanh tao, ngọt ngào và giàu cảm xúc yêu thương. Smart Flower gợi ý hai mẫu hoa tươi Đà Lạt đồng điệu để bạn lựa chọn.\n\n[SUGGESTED_FLOWERS: 1, 6]";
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
