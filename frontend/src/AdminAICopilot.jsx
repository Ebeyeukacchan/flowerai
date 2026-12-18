import React, { useState, useEffect, useRef } from "react";
import {
  ShieldCheck,
  Send,
  X,
  CheckCircle2,
  AlertTriangle,
  Package,
  PlusCircle,
  TrendingUp,
  RefreshCw,
} from "lucide-react";

const normVi = (str) =>
  (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();

const parsePriceValue = (rawStr) => {
  if (!rawStr) return null;
  const s = normVi(rawStr).replace(/\s+/g, "");
  // 1.2tr / 1,5trieu
  const tr = s.match(/(\d+(?:[.,]\d+)?)(?:tr|trieu)/);
  if (tr) return Math.round(parseFloat(tr[1].replace(",", ".")) * 1000000);
  // 480k / 480nghin
  const k = s.match(/(\d+(?:[.,]\d+)?)(?:k|nghin|ngan)/);
  if (k) return Math.round(parseFloat(k[1].replace(",", ".")) * 1000);
  // 480.000 / 480,000 / 480000
  const digits = s.replace(/[.,đd]/g, "").match(/\d{4,9}/);
  if (digits) return parseInt(digits[0], 10);
  return null;
};

export default function AdminAICopilot({
  isOpen,
  onClose,
  onOpen,
  backendUrl,
  authToken,
  adminOrders,
  adminProducts,
  adminStats,
  onRefreshAll,
  onSwitchAdminTab,
}) {
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text:
        "Xin chào Quản Trị Viên! Mình là **Admin AI Copilot** — trợ lý vận hành riêng của Smart Flower.\n" +
        "Mình có thể hỗ trợ bạn **rà soát đơn có vấn đề**, **duyệt đơn & chấp nhận thanh toán**, **kiểm tra tồn kho**, **thêm sản phẩm**, **điều chỉnh giá** và **xem nhanh doanh thu** ngay tại đây!",
      isWelcome: true,
    },
  ]);
  const [input, setInput] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [addProductDraft, setAddProductDraft] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    if (isOpen && endRef.current) {
      endRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isBusy, addProductDraft, isOpen]);

  const appendBot = (msgObj) => {
    setMessages((prev) => [...prev, { sender: "bot", ...msgObj }]);
  };

  // Tìm sản phẩm theo ID hoặc tên gần đúng
  const findProductFromText = (rawText) => {
    const norm = normVi(rawText);
    const idMatch = norm.match(/(?:id|#)\s*(\d+)/);
    if (idMatch) {
      const fid = parseInt(idMatch[1], 10);
      const exact = adminProducts.find((p) => p.id === fid);
      if (exact) return exact;
    }
    const sorted = [...adminProducts].sort((a, b) => (b.name || "").length - (a.name || "").length);
    for (const p of sorted) {
      const pNorm = normVi(p.name);
      if (pNorm.length >= 5 && norm.includes(pNorm)) return p;
    }
    // Khớp từ khóa quan trọng (ít nhất 2 từ khớp tên sản phẩm)
    const words = norm.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !["gia", "thanh", "sua", "doi", "kho", "ton", "hoa", "san", "pham", "them", "nhap", "ban", "cho", "cap", "nhat"].includes(w));
    if (words.length >= 2) {
      let best = null;
      let bestScore = 0;
      for (const p of adminProducts) {
        const pNorm = normVi(p.name);
        const hits = words.filter((w) => pNorm.includes(w)).length;
        if (hits >= 2 && hits > bestScore) {
          bestScore = hits;
          best = p;
        }
      }
      if (best) return best;
    }
    return null;
  };

  // Kiểm toán toàn bộ đơn hàng tìm vấn đề (tồn kho, SĐT/địa chỉ, đơn chờ duyệt, đơn giá trị cao)
  const auditOrders = () => {
    const productMap = new Map(adminProducts.map((p) => [p.id, p]));
    const flagged = [];

    for (const o of adminOrders) {
      const issues = [];
      if (o.status === "Chờ xác nhận") {
        issues.push("Đang chờ duyệt & xác nhận thanh toán");
      }
      const phoneDigits = (o.customer_phone || "").replace(/\D/g, "");
      if (phoneDigits.length < 9 || phoneDigits.length > 11) {
        issues.push(`SĐT bất thường (${o.customer_phone || "trống"})`);
      }
      if (!(o.delivery_address || "").trim() || (o.delivery_address || "").trim().length < 8) {
        issues.push("Địa chỉ giao hoa quá ngắn/thiếu chi tiết");
      }
      if (Number(o.total_amount || 0) >= 1000000 && o.status === "Chờ xác nhận") {
        issues.push("Đơn giá trị cao (≥ 1 triệu) — cần đối chiếu VietQR kỹ");
      }
      if (o.status === "Chờ xác nhận" && Array.isArray(o.items)) {
        for (const it of o.items) {
          const prod = productMap.get(it.flower_id);
          if (prod && prod.stock_quantity < it.quantity) {
            issues.push(`Thiếu kho "${prod.name}" (đặt ${it.quantity}, kho còn ${prod.stock_quantity})`);
          } else if (prod && prod.is_active === false) {
            issues.push(`Mẫu "${prod.name}" hiện đang bị ẩn`);
          }
        }
      }
      if (issues.length > 0 && o.status !== "Đã hoàn thành" && o.status !== "Đã hủy") {
        flagged.push({ order: o, issues });
      }
    }
    return flagged;
  };

  // Gọi API thật cập nhật trạng thái đơn (Duyệt / Chấp nhận thanh toán / Giao / Hoàn thành / Hủy)
  const executeOrderStatus = async (order, newStatus, labelAction = "") => {
    if (!order) return;
    setIsBusy(true);
    try {
      const res = await fetch(`${backendUrl}/api/orders/${order.id}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        appendBot({
          text: `⚠️ Không thể cập nhật đơn **${order.order_code}**: ${data.detail || "Vui lòng kiểm tra tồn kho hoặc quyền Admin!"}`,
        });
        return;
      }
      onRefreshAll();
      const stockNote =
        newStatus === "Đã hủy"
          ? " (đã tự động hoàn tồn kho nếu trước đó đã trừ)"
          : newStatus === "Đã xác nhận" || newStatus === "Đang giao hoa" || newStatus === "Đã hoàn thành"
            ? " (đã tự động kiểm tra & trừ tồn kho theo cờ stock_deducted)"
            : "";
      appendBot({
        text: `✅ **${labelAction || "Đã cập nhật"} đơn ${order.order_code}** sang trạng thái **${newStatus}**${stockNote}! Dữ liệu Bảng Quản Trị đã được làm mới.`,
      });
    } catch {
      appendBot({ text: "⚠️ Lỗi kết nối máy chủ khi cập nhật trạng thái đơn hàng." });
    } finally {
      setIsBusy(false);
    }
  };

  // Gọi API thật cập nhật giá hoặc tồn kho sản phẩm
  const executeProductUpdate = async (product, patch, summaryText) => {
    if (!product) return;
    setIsBusy(true);
    try {
      const res = await fetch(`${backendUrl}/api/flowers/${product.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        appendBot({
          text: `⚠️ Không thể cập nhật **${product.name}**: ${data.detail || "Lỗi dữ liệu đầu vào."}`,
        });
        return;
      }
      onRefreshAll();
      appendBot({ text: `✅ ${summaryText} — Đã đồng bộ ngay lên cửa hàng & Florist AI!` });
    } catch {
      appendBot({ text: "⚠️ Lỗi kết nối khi cập nhật sản phẩm." });
    } finally {
      setIsBusy(false);
    }
  };

  // Gọi API thật xóa mềm sản phẩm
  const executeSoftDelete = async (product) => {
    setIsBusy(true);
    try {
      const res = await fetch(`${backendUrl}/api/flowers/${product.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        appendBot({ text: `⚠️ Không thể ẩn sản phẩm **${product.name}**.` });
        return;
      }
      onRefreshAll();
      appendBot({
        text: `✅ Đã ẩn (xóa mềm) **${product.name}** (ID #${product.id}) khỏi cửa hàng nhưng vẫn giữ toàn vẹn lịch sử đơn hàng cũ!`,
      });
    } catch {
      appendBot({ text: "⚠️ Lỗi kết nối khi ẩn sản phẩm." });
    } finally {
      setIsBusy(false);
    }
  };

  // Gọi API thật thêm sản phẩm mới
  const executeCreateProduct = async (draft) => {
    const name = (draft.name || "").trim();
    const price = Number(draft.price);
    const stock = Math.floor(Number(draft.stock_quantity));
    if (!name || isNaN(price) || price <= 0 || isNaN(stock) || stock < 0) {
      appendBot({ text: "⚠️ Vui lòng nhập đầy đủ Tên hoa, Giá bán (> 0) và Tồn kho (≥ 0) nhé!" });
      return;
    }
    setIsBusy(true);
    try {
      const res = await fetch(`${backendUrl}/api/flowers/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name,
          price,
          stock_quantity: stock,
          occasion: draft.occasion || "Sinh nhật",
          color_tone: draft.color_tone || "Hồng Pastel",
          image_url: draft.image_url || "/flowers/flower_01.jpg",
          description: draft.description || `Mẫu hoa tươi ${name} tuyển chọn tại Smart Flower.`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        appendBot({ text: `⚠️ Không thể thêm sản phẩm: ${data.detail || "Vui lòng kiểm tra lại dữ liệu."}` });
        return;
      }
      setAddProductDraft(null);
      onRefreshAll();
      if (onSwitchAdminTab) onSwitchAdminTab("products");
      appendBot({
        text:
          `🎉 Đã thêm thành công sản phẩm mới **${name}** (ID #${data.id || "mới"}) — Giá **${price.toLocaleString("vi-VN")} đ**, Tồn kho **${stock} bó**, Dịp **${draft.occasion || "Sinh nhật"}**!\n` +
          `Sản phẩm đã xuất hiện ngay trong Tab Quản lý Sản phẩm và trên Cửa hàng.`,
      });
    } catch {
      appendBot({ text: "⚠️ Lỗi kết nối khi thêm sản phẩm mới." });
    } finally {
      setIsBusy(false);
    }
  };

  // Xử lý ngôn ngữ tự nhiên của Admin
  const handleAdminCommand = async (customCmd = null) => {
    const raw = (customCmd !== null ? customCmd : input).trim();
    if (!raw || isBusy) return;
    if (customCmd === null) setInput("");

    setMessages((prev) => [...prev, { sender: "user", text: raw }]);
    const norm = normVi(raw);

    // 1. RÀ SOÁT ĐƠN HÀNG CÓ VẤN ĐỀ / ĐƠN CHỜ DUYỆT
    if (/(van de|ra soat|kiem tra don|don cho|can duyet|bat thuong|duyet don nao)/.test(norm) && !/dh[-_ ]?[a-z0-9]{4,10}/i.test(raw)) {
      const flagged = auditOrders();
      if (flagged.length === 0) {
        appendBot({
          text: `✨ Tuyệt vời! Toàn bộ **${adminOrders.length} đơn hàng** hiện tại đều hợp lệ, không có đơn nào chờ xác nhận hay thiếu tồn kho.`,
        });
      } else {
        appendBot({
          text: `🔍 Mình vừa rà soát **${adminOrders.length} đơn hàng** và phát hiện **${flagged.length} đơn cần Admin kiểm tra / duyệt**:`,
          auditCards: flagged,
        });
      }
      return;
    }

    // 2. DUYỆT TẤT CẢ ĐƠN CHỜ XÁC NHẬN
    if (/(duyet tat ca|xac nhan tat ca|chap nhan tat ca)/.test(norm)) {
      const pending = adminOrders.filter((o) => o.status === "Chờ xác nhận");
      if (pending.length === 0) {
        appendBot({ text: "✅ Hiện không có đơn hàng nào đang ở trạng thái **Chờ xác nhận**." });
        return;
      }
      setIsBusy(true);
      let okCount = 0;
      for (const o of pending) {
        try {
          const res = await fetch(`${backendUrl}/api/orders/${o.id}/status`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ status: "Đã xác nhận" }),
          });
          if (res.ok) okCount++;
        } catch {
          // ignore individual failure
        }
      }
      setIsBusy(false);
      onRefreshAll();
      appendBot({
        text: `✅ Đã duyệt & chấp nhận thanh toán thành công **${okCount}/${pending.length} đơn chờ xác nhận** (tự động trừ tồn kho tương ứng)!`,
      });
      return;
    }

    // 3. DUYỆT / CHẤP NHẬN THANH TOÁN / GIAO / HOÀN THÀNH / HỦY 1 ĐƠN CỤ THỂ THEO MÃ DH-xxxx
    const codeMatch = raw.match(/DH[-_ ]?([A-Za-z0-9]{4,10})/i);
    if (codeMatch) {
      const codeUpper = `DH-${codeMatch[1].toUpperCase()}`;
      const targetOrder = adminOrders.find((o) => (o.order_code || "").toUpperCase() === codeUpper);
      if (!targetOrder) {
        appendBot({
          text: `⚠️ Không tìm thấy mã đơn **${codeUpper}** trong hệ thống. Các mã đơn hiện có: ${adminOrders.slice(0, 5).map((o) => o.order_code).join(", ")}.`,
        });
        return;
      }
      if (/(huy|tu choi|cancel)/.test(norm)) {
        await executeOrderStatus(targetOrder, "Đã hủy", "Đã hủy");
        return;
      }
      if (/(hoan thanh|da giao|xong)/.test(norm)) {
        await executeOrderStatus(targetOrder, "Đã hoàn thành", "Đã hoàn thành");
        return;
      }
      if (/(dang giao|giao hoa|giao hang|ship)/.test(norm)) {
        await executeOrderStatus(targetOrder, "Đang giao hoa", "Chuyển giao hoa");
        return;
      }
      if (/(duyet|chap nhan|thanh toan|xac nhan|dong y|ok)/.test(norm)) {
        await executeOrderStatus(targetOrder, "Đã xác nhận", "Đã duyệt & chấp nhận thanh toán");
        return;
      }
      // Xem chi tiết đơn + nút thao tác nhanh
      appendBot({
        text: `📋 Chi tiết đơn **${targetOrder.order_code}** (${targetOrder.status}) — **${Number(targetOrder.total_amount || 0).toLocaleString("vi-VN")} đ**:`,
        auditCards: [{ order: targetOrder, issues: [`Trạng thái hiện tại: ${targetOrder.status}`] }],
      });
      return;
    }

    // 4. THÊM SẢN PHẨM MỚI (tự tách tên, giá, tồn kho, dịp hoặc mở form nhanh trong chat)
    if (/(them san pham|them hoa|tao san pham|them mau hoa|bo hoa moi)/.test(norm)) {
      const priceVal = parsePriceValue(raw);
      const stockMatch = norm.match(/(?:ton kho|kho|so luong|sl)\s*[:=]?\s*(\d{1,4})/);
      const stockVal = stockMatch ? stockMatch[1] : "15";

      let occ = "Sinh nhật";
      if (norm.includes("khai truong")) occ = "Khai trương";
      else if (norm.includes("tinh yeu")) occ = "Tình yêu";
      else if (norm.includes("tot nghiep")) occ = "Tốt nghiệp";
      else if (norm.includes("chia buon")) occ = "Chia buồn";

      // Bóc tên sản phẩm sau "thêm sản phẩm / thêm hoa" cho tới trước "giá / tồn / dịp"
      let extractedName = "";
      const nameMatch = raw.match(/(?:thêm\s+sản\s+phẩm|thêm\s+mẫu\s+hoa|thêm\s+hoa|tạo\s+sản\s+phẩm)\s+(.+?)(?=\s+(?:giá|tồn|kho|dịp|số\s+lượng)|$)/i);
      if (nameMatch && nameMatch[1]) {
        const cleaned = nameMatch[1].replace(/^[:\-"“]+|["”\s]+$/g, "").trim();
        if (cleaned.length >= 3 && !/^mới$/i.test(cleaned)) {
          extractedName = cleaned;
        }
      }

      if (extractedName && priceVal && priceVal > 0) {
        await executeCreateProduct({
          name: extractedName,
          price: priceVal,
          stock_quantity: stockVal,
          occasion: occ,
          color_tone: "Hồng Pastel",
          image_url: "/flowers/flower_01.jpg",
          description: `Mẫu hoa tươi ${extractedName} thêm mới qua Admin AI Copilot.`,
        });
        return;
      }

      setAddProductDraft({
        name: extractedName,
        price: priceVal ? String(priceVal) : "550000",
        stock_quantity: stockVal,
        occasion: occ,
        color_tone: "Hồng Pastel",
        image_url: "/flowers/flower_01.jpg",
        description: "",
      });
      appendBot({
        text:
          "➕ Mình đã mở sẵn **Phiếu Thêm Sản Phẩm Nhanh** ngay bên dưới!\n" +
          "Bạn có thể điền tên hoa, giá, tồn kho rồi bấm **Lưu sản phẩm**, hoặc nhắn 1 câu kiểu: `Thêm sản phẩm Hoa Hồng Nhung VIP giá 650k tồn kho 15 dịp Tình yêu` nhé!",
      });
      return;
    }

    // 5. ĐIỀU CHỈNH GIÁ BÁN (vd: "đổi giá ID 1 thành 480k", "sửa giá Bó hoa Sinh Nhật Ngọt Ngào thành 490000")
    if (/(doi gia|sua gia|chinh gia|cap nhat gia|giam gia|tang gia)/.test(norm)) {
      const targetProd = findProductFromText(raw);
      // Lấy giá sau chữ "thành / là / =" hoặc số giá cuối câu
      const afterTarget = raw.split(/(?:thành|thanh|là|la|=|:)/i).pop() || raw;
      const newPrice = parsePriceValue(afterTarget) || parsePriceValue(raw);
      if (!targetProd) {
        appendBot({
          text:
            "⚠️ Mình chưa rõ bạn muốn đổi giá bó hoa nào. Bạn ghi kèm **ID** hoặc **tên bó hoa** giúp mình nhé!\n" +
            "Ví dụ: `Đổi giá ID 1 thành 480k` hoặc `Sửa giá Bó hoa Sinh Nhật Ngọt Ngào thành 490000`.",
        });
        return;
      }
      if (!newPrice || newPrice <= 0) {
        appendBot({
          text: `Bạn muốn đổi giá **${targetProd.name}** (hiện tại **${Number(targetProd.price).toLocaleString("vi-VN")} đ**) thành bao nhiêu? Ví dụ: \`Đổi giá ID ${targetProd.id} thành 490k\`.`,
        });
        return;
      }
      await executeProductUpdate(
        targetProd,
        { price: newPrice },
        `Đã điều chỉnh giá **${targetProd.name}** (ID #${targetProd.id}): **${Number(targetProd.price).toLocaleString("vi-VN")} đ → ${newPrice.toLocaleString("vi-VN")} đ**`
      );
      return;
    }

    // 6. NHẬP THÊM / CẬP NHẬT TỒN KHO (vd: "nhập thêm 10 bó ID 3", "cập nhật tồn kho ID 2 thành 25")
    if (/(nhap them|cong them|bo sung kho|cap nhat ton|sua ton|dat ton|chinh kho)/.test(norm)) {
      const targetProd = findProductFromText(raw);
      if (!targetProd) {
        appendBot({
          text: "⚠️ Bạn ghi kèm **ID** hoặc **tên bó hoa** cần cập nhật tồn kho nhé! Ví dụ: `Nhập thêm 10 bó cho ID 3` hoặc `Cập nhật tồn kho ID 1 thành 25`.",
        });
        return;
      }
      const isAdd = /(nhap them|cong them|bo sung)/.test(norm);
      // Bỏ phần ID #x để không nhầm số ID là số lượng
      const withoutId = norm.replace(/(?:id|#)\s*\d+/g, "");
      const numMatch = withoutId.match(/\b(\d{1,4})\b/);
      if (!numMatch) {
        appendBot({ text: `Bạn muốn cập nhật số lượng tồn kho cho **${targetProd.name}** là bao nhiêu bó?` });
        return;
      }
      const val = parseInt(numMatch[1], 10);
      const nextStock = isAdd ? Number(targetProd.stock_quantity || 0) + val : val;
      await executeProductUpdate(
        targetProd,
        { stock_quantity: nextStock },
        `Đã cập nhật tồn kho **${targetProd.name}** (ID #${targetProd.id}): **${targetProd.stock_quantity} → ${nextStock} bó**`
      );
      return;
    }

    // 7. ẨN / MỞ BÁN LẠI SẢN PHẨM (XÓA MỀM)
    if (/(an san pham|xoa mem|an hoa|ngung ban|mo ban lai|khoi phuc)/.test(norm)) {
      const targetProd = findProductFromText(raw);
      if (!targetProd) {
        appendBot({ text: "⚠️ Bạn nêu rõ **ID** hoặc **tên bó hoa** cần ẩn / khôi phục nhé! Ví dụ: `Ẩn sản phẩm ID 5` hoặc `Mở bán lại ID 5`." });
        return;
      }
      if (/(mo ban lai|khoi phuc)/.test(norm)) {
        await executeProductUpdate(
          targetProd,
          { is_active: true },
          `Đã mở bán lại **${targetProd.name}** (ID #${targetProd.id})`
        );
      } else {
        await executeSoftDelete(targetProd);
      }
      return;
    }

    // 8. KIỂM TRA TỒN KHO (CHUNG HOẶC ĐÍCH DANH 1 MẪU HOA)
    if (/(ton kho|trong kho|het hang|sap het|con bao nhieu|kiem tra kho|con khong)/.test(norm)) {
      const specific = findProductFromText(raw);
      if (specific) {
        appendBot({
          text:
            `📦 **${specific.name}** (ID #${specific.id}):\n` +
            `• Tồn kho hiện tại: **${specific.stock_quantity} bó**\n` +
            `• Giá bán: **${Number(specific.price).toLocaleString("vi-VN")} đ**\n` +
            `• Trạng thái: **${specific.is_active === false ? "Đã ẩn" : "Đang mở bán"}**`,
          stockItems: [specific],
        });
        return;
      }
      const activeList = adminProducts.filter((p) => p.is_active !== false);
      const outOfStock = activeList.filter((p) => Number(p.stock_quantity) <= 0);
      const lowStock = activeList.filter((p) => Number(p.stock_quantity) > 0 && Number(p.stock_quantity) <= 6);
      const totalUnits = activeList.reduce((s, p) => s + Number(p.stock_quantity || 0), 0);
      const showItems = [...outOfStock, ...lowStock].slice(0, 5);
      const fallbackLowest =
        showItems.length > 0
          ? showItems
          : [...activeList].sort((a, b) => a.stock_quantity - b.stock_quantity).slice(0, 4);

      appendBot({
        text:
          `📦 **Báo cáo kho hoa Smart Flower:**\n` +
          `• Đang mở bán: **${activeList.length}/${adminProducts.length} mẫu** (tổng **${totalUnits} bó** trong kho)\n` +
          `• Hết hàng (0 bó): **${outOfStock.length} mẫu** • Sắp hết (≤ 6 bó): **${lowStock.length} mẫu**\n` +
          `Danh sách mẫu có tồn kho thấp nhất (bấm **+10 bó** để nhập kho nhanh):`,
        stockItems: fallbackLowest,
      });
      return;
    }

    // 9. BÁO CÁO DOANH THU & TỔNG QUAN
    if (/(doanh thu|thong ke|bao cao|tong quan|ban chay)/.test(norm)) {
      const validOrders = adminOrders.filter((o) => o.status !== "Đã hủy");
      const revenue = validOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
      const pending = adminOrders.filter((o) => o.status === "Chờ xác nhận").length;
      const shipping = adminOrders.filter((o) => o.status === "Đang giao hoa").length;
      const done = adminOrders.filter((o) => o.status === "Đã hoàn thành").length;
      const topName = adminStats?.top_flowers?.[0]?.flower_name;
      if (onSwitchAdminTab) onSwitchAdminTab("charts");
      appendBot({
        text:
          `📊 **Tổng quan kinh doanh Smart Flower:**\n` +
          `• Doanh thu thực (trừ đơn hủy): **${revenue.toLocaleString("vi-VN")} đ**\n` +
          `• Tổng đơn hàng: **${adminOrders.length} đơn** (Chờ duyệt: ${pending} • Đang giao: ${shipping} • Hoàn thành: ${done})\n` +
          (topName ? `• Mẫu hoa bán chạy nhất: **${topName}**\n` : "") +
          `Mình đã mở sẵn Tab **Biểu Đồ Doanh Thu** trên trang để bạn xem chi tiết!`,
      });
      return;
    }

    // 10. HƯỚNG DẪN CÁC LỆNH ADMIN AI HỖ TRỢ
    appendBot({
      text:
        "Mình là **Admin AI Copilot**, bạn có thể ra lệnh trực tiếp cho mình bằng tiếng Việt tự nhiên:\n" +
        "• `Rà soát đơn có vấn đề` — kiểm tra đơn chờ duyệt, thiếu tồn kho, sai SĐT\n" +
        "• `Duyệt đơn DH-2881` / `Chấp nhận thanh toán đơn DH-2881` / `Hủy đơn DH-2881`\n" +
        "• `Kiểm tra kho` / `Tồn kho ID 3` / `Nhập thêm 10 bó ID 3`\n" +
        "• `Đổi giá ID 1 thành 480k`\n" +
        "• `Thêm sản phẩm Hoa Hồng VIP giá 650k tồn kho 15 dịp Tình yêu`\n" +
        "• `Báo cáo doanh thu`",
    });
  };

  const renderBoldText = (text) =>
    (text || "").split("\n").map((line, i) => (
      <p key={i} style={{ margin: "3px 0", lineHeight: "1.55" }}>
        {line.split(/(\*\*.*?\*\*|`.*?`)/g).map((part, j) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return (
              <strong key={j} style={{ color: "#065f46", fontWeight: 700 }}>
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith("`") && part.endsWith("`")) {
            return (
              <code
                key={j}
                style={{
                  background: "#ecfdf5",
                  color: "#065f46",
                  padding: "1px 5px",
                  borderRadius: "5px",
                  fontSize: "11.5px",
                }}
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return part;
        })}
      </p>
    ));

  if (!isOpen) {
    return (
      <button
        type="button"
        className="floating-ai-chat-fab admin-ai-fab"
        onClick={onOpen}
        title="Mở Trợ Lý Quản Trị AI (Admin Copilot)"
        aria-label="Mở Trợ Lý Quản Trị AI"
      >
        <ShieldCheck size={20} />
        <span>Admin AI</span>
      </button>
    );
  }

  return (
    <div className="chat-window admin-ai-window">
      <div className="chat-header admin-ai-header">
        <div>
          <h3 style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <ShieldCheck size={18} /> Admin AI Copilot
          </h3>
          <div className="chat-status">
            <span className="status-dot"></span>
            <span>Duyệt đơn • Kho • Giá • Sản phẩm (RBAC)</span>
          </div>
        </div>
        <button
          type="button"
          className="chat-close-btn"
          onClick={onClose}
          aria-label="Đóng Admin AI Copilot"
          title="Đóng (Esc)"
        >
          <X size={18} />
        </button>
      </div>

      <div className="chat-messages">
        {messages.map((m, idx) => (
          <div key={idx} className={`message ${m.sender === "user" ? "user admin-user-msg" : "bot"}`}>
            <div>{renderBoldText(m.text)}</div>

            {/* Các nút lệnh nhanh ở lời chào */}
            {m.isWelcome && (
              <div className="quick-prompts" style={{ marginTop: "8px" }}>
                <button type="button" className="prompt-chip admin-chip" onClick={() => handleAdminCommand("Rà soát đơn có vấn đề")}>
                  🔍 Rà soát đơn có vấn đề
                </button>
                <button type="button" className="prompt-chip admin-chip" onClick={() => handleAdminCommand("Kiểm tra tồn kho")}>
                  📦 Kiểm tra kho hoa
                </button>
                <button type="button" className="prompt-chip admin-chip" onClick={() => handleAdminCommand("Thêm sản phẩm mới")}>
                  ➕ Thêm sản phẩm
                </button>
                <button type="button" className="prompt-chip admin-chip" onClick={() => handleAdminCommand("Báo cáo doanh thu")}>
                  💰 Báo cáo doanh thu
                </button>
              </div>
            )}

            {/* Thẻ rà soát đơn hàng kèm nút duyệt / chấp nhận thanh toán / hủy 1 chạm */}
            {m.auditCards && m.auditCards.length > 0 && (
              <div className="admin-ai-card-list">
                {m.auditCards.map(({ order, issues }) => (
                  <div key={order.id} className="admin-ai-order-card">
                    <div className="admin-ai-order-top">
                      <strong>{order.order_code}</strong>
                      <span className="admin-ai-price">
                        {Number(order.total_amount || 0).toLocaleString("vi-VN")} đ
                      </span>
                    </div>
                    <div className="admin-ai-order-meta">
                      👤 {order.customer_name} ({order.customer_phone}) • 📍 {order.delivery_address}
                    </div>
                    <div className="admin-ai-issues">
                      {issues.map((iss, ii) => (
                        <div key={ii} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          <AlertTriangle size={11} color="#b45309" />
                          <span>{iss}</span>
                        </div>
                      ))}
                    </div>
                    <div className="admin-ai-action-row">
                      {order.status === "Chờ xác nhận" && (
                        <button
                          type="button"
                          className="admin-ai-btn approve"
                          disabled={isBusy}
                          onClick={() => executeOrderStatus(order, "Đã xác nhận", "Đã duyệt & chấp nhận thanh toán")}
                        >
                          ✅ Duyệt & Nhận TT
                        </button>
                      )}
                      {order.status !== "Đang giao hoa" && order.status !== "Đã hoàn thành" && (
                        <button
                          type="button"
                          className="admin-ai-btn ship"
                          disabled={isBusy}
                          onClick={() => executeOrderStatus(order, "Đang giao hoa", "Chuyển giao hoa")}
                        >
                          🚚 Giao hoa
                        </button>
                      )}
                      {order.status !== "Đã hoàn thành" && (
                        <button
                          type="button"
                          className="admin-ai-btn done"
                          disabled={isBusy}
                          onClick={() => executeOrderStatus(order, "Đã hoàn thành", "Hoàn thành")}
                        >
                          ✔ Xong
                        </button>
                      )}
                      {order.status !== "Đã hủy" && (
                        <button
                          type="button"
                          className="admin-ai-btn cancel"
                          disabled={isBusy}
                          onClick={() => executeOrderStatus(order, "Đã hủy", "Hủy")}
                        >
                          ✕ Hủy
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Thẻ tồn kho kèm nút nhập thêm +10 bó 1 chạm */}
            {m.stockItems && m.stockItems.length > 0 && (
              <div className="admin-ai-card-list">
                {m.stockItems.map((prod) => (
                  <div key={prod.id} className="admin-ai-stock-row">
                    <img src={prod.image_url} alt={prod.name} className="chat-flower-img" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="chat-flower-name" title={prod.name}>
                        #{prod.id} • {prod.name}
                      </div>
                      <div style={{ fontSize: "11.5px", color: prod.stock_quantity <= 5 ? "#b91c1c" : "#047857", fontWeight: 700 }}>
                        Tồn: {prod.stock_quantity} bó • {Number(prod.price).toLocaleString("vi-VN")} đ
                      </div>
                    </div>
                    <button
                      type="button"
                      className="admin-ai-btn approve"
                      disabled={isBusy}
                      onClick={() =>
                        executeProductUpdate(
                          prod,
                          { stock_quantity: Number(prod.stock_quantity || 0) + 10 },
                          `Đã nhập thêm 10 bó cho **${prod.name}** (${prod.stock_quantity} → ${Number(prod.stock_quantity || 0) + 10} bó)`
                        )
                      }
                    >
                      +10 bó
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Phiếu thêm sản phẩm mới tương tác ngay trong Admin AI Chat */}
        {addProductDraft && (
          <div className="chat-inline-order-card" style={{ borderColor: "#059669", background: "#f0fdf4" }}>
            <div className="chat-inline-order-title" style={{ color: "#065f46" }}>
              <span>➕ Thêm Sản Phẩm Hoa Mới</span>
              <button
                type="button"
                onClick={() => setAddProductDraft(null)}
                style={{ border: "none", background: "transparent", color: "#b91c1c", cursor: "pointer", fontSize: "12px", fontWeight: 700 }}
              >
                ✕ Hủy
              </button>
            </div>
            <div className="chat-inline-order-fields">
              <input
                type="text"
                placeholder="Tên bó hoa mới *"
                value={addProductDraft.name}
                onChange={(e) => setAddProductDraft((d) => ({ ...d, name: e.target.value }))}
              />
              <div style={{ display: "flex", gap: "6px" }}>
                <input
                  type="text"
                  placeholder="Giá (VD: 550000) *"
                  value={addProductDraft.price}
                  onChange={(e) => setAddProductDraft((d) => ({ ...d, price: e.target.value }))}
                />
                <input
                  type="text"
                  placeholder="Tồn kho (VD: 15) *"
                  value={addProductDraft.stock_quantity}
                  onChange={(e) => setAddProductDraft((d) => ({ ...d, stock_quantity: e.target.value }))}
                />
              </div>
              <select
                value={addProductDraft.occasion}
                onChange={(e) => setAddProductDraft((d) => ({ ...d, occasion: e.target.value }))}
                style={{ padding: "7px 10px", borderRadius: "9px", border: "1px solid #cbd5e1", fontSize: "12.5px", background: "#fff" }}
              >
                <option value="Sinh nhật">Dịp: Sinh nhật</option>
                <option value="Khai trương">Dịp: Khai trương</option>
                <option value="Tình yêu">Dịp: Tình yêu</option>
                <option value="Tốt nghiệp">Dịp: Tốt nghiệp</option>
                <option value="Chia buồn">Dịp: Chia buồn</option>
              </select>
            </div>
            <button
              type="button"
              className="chat-inline-order-submit"
              style={{ background: "linear-gradient(135deg, #065f46 0%, #059669 100%)" }}
              disabled={isBusy}
              onClick={() => executeCreateProduct(addProductDraft)}
            >
              {isBusy ? "Đang lưu sản phẩm..." : "✅ Lưu sản phẩm vào kho"}
            </button>
          </div>
        )}

        {isBusy && (
          <div className="message bot" style={{ fontStyle: "italic", color: "#047857" }}>
            🛡️ Admin AI đang xử lý dữ liệu hệ thống...
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="chat-input-area">
        <input
          type="text"
          className="chat-input"
          placeholder="Lệnh Admin: Duyệt đơn, Kiểm tra kho, Đổi giá ID 1..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdminCommand()}
        />
        <button
          type="button"
          className="chat-send-btn"
          style={{ background: "#065f46" }}
          onClick={() => handleAdminCommand()}
          disabled={isBusy || !input.trim()}
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
