import React, { useState, useEffect, useRef } from 'react';
import { 
  ShoppingBag, 
  MessageCircle, 
  Send, 
  Sparkles, 
  X, 
  Trash2, 
  CheckCircle2, 
  ArrowRight, 
  ShieldCheck, 
  Store, 
  Clock, 
  Truck, 
  Check, 
  Search, 
  QrCode, 
  Banknote, 
  Copy,
  Camera,
  Wand2,
  Compass,
  Heart,
  RefreshCw,
  Star,
  Eye,
  Award,
  Phone,
  MapPin,
  ChevronRight,
  Volume2,
  VolumeX,
  Menu,
  Flower2,
  Feather,
  User,
  LogOut,
  Lock,
  Mail,
  Package,
  UserPlus
} from 'lucide-react';
import AdminAICopilot from './AdminAICopilot';

const BACKEND_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/$/, "")
  : (typeof window !== "undefined" &&
      (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
        ? "http://127.0.0.1:8000"
        : "");

const OCCASIONS = [
  { name: "Tất cả", icon: "🌸" },
  { name: "Sinh nhật", icon: "🎂" },
  { name: "Khai trương", icon: "🎉" },
  { name: "Tình yêu", icon: "💖" },
  { name: "Tốt nghiệp", icon: "🎓" },
  { name: "Chia buồn", icon: "🕊️" }
];

const ZODIAC_DATA = [
  { sign: "Bạch Dương", date: "21/3 - 19/4", flower: "Hoa Tulip Đỏ & Hồng Môn", meaning: "Nhiệt huyết, dũng cảm và tiên phong dẫn lối", flowerId: 5 },
  { sign: "Kim Ngưu", date: "20/4 - 20/5", flower: "Hoa Ly Trắng & Lan Hồ Điệp", meaning: "Điềm tĩnh, kiên định và nét đẹp thanh tao quý phái", flowerId: 3 },
  { sign: "Song Tử", date: "21/5 - 20/6", flower: "Hoa Lavender & Hoa Hồng Kem", meaning: "Thông minh, vui vẻ, biến hóa linh hoạt đầy màu sắc", flowerId: 1 },
  { sign: "Cự Giải", date: "21/6 - 22/7", flower: "Hoa Hồng Trắng & Hoa Thạch Thảo", meaning: "Tình cảm, dịu dàng, chu đáo hướng về gia đình", flowerId: 7 },
  { sign: "Sư Tử", date: "23/7 - 22/8", flower: "Hoa Hướng Dương Hoàng Kim", meaning: "Rực rỡ, kiêu hãnh, tự tin và luôn tỏa sáng", flowerId: 2 },
  { sign: "Xử Nữ", date: "23/8 - 22/9", flower: "Hoa Cúc Tana & Cát Tường", meaning: "Thuần khiết, tỉ mỉ, trân trọng sự hoàn hảo tinh tế", flowerId: 33 },
  { sign: "Thiên Bình", date: "23/9 - 22/10", flower: "Hoa Hồng Pastel & Cẩm Chướng", meaning: "Cân bằng, thanh lịch, duyên dáng và yêu chuộng cái đẹp", flowerId: 23 },
  { sign: "Bọ Cạp", date: "23/10 - 21/11", flower: "Hoa Hồng Đỏ Nhung Ecuador", meaning: "Quyến rũ, bí ẩn, đam mê nồng nhiệt và thủy chung", flowerId: 8 },
  { sign: "Nhân Mã", date: "22/11 - 21/12", flower: "Hoa Cẩm Tú Cầu Xanh Biển", meaning: "Tự do, lạc quan, thích phiêu lưu và khám phá thế giới", flowerId: 10 },
  { sign: "Ma Kết", date: "22/12 - 19/1", flower: "Lan Mokara & Hoa Baby Trắng", meaning: "Bền bỉ, trách nhiệm, thành công và trường tồn", flowerId: 18 },
  { sign: "Bảo Bình", date: "20/1 - 18/2", flower: "Hoa Hồng Xanh Cobalt Độc Bản", meaning: "Sáng tạo, độc đáo, nhân ái và tư duy vượt thời đại", flowerId: 28 },
  { sign: "Song Ngư", date: "19/2 - 20/3", flower: "Hoa Cúc Mẫu Đơn & Baby Pastel", meaning: "Lãng mạn, mơ mộng, tâm hồn nghệ thuật và ngọt ngào", flowerId: 4 }
];

// Hiệu ứng cánh hoa rơi bồng bềnh
function FallingPetals() {
  const petals = Array.from({ length: 18 }).map((_, i) => ({
    id: i,
    left: `${(i * 5.6) % 100}%`,
    animationDuration: `${7 + (i % 6) * 1.5}s`,
    animationDelay: `${(i % 5) * 1.3}s`,
    width: `${12 + (i % 4) * 4}px`,
    height: `${14 + (i % 4) * 5}px`,
    opacity: 0.4 + (i % 3) * 0.15
  }));

  return (
    <div className="falling-petals-layer">
      {petals.map(p => (
        <div
          key={p.id}
          className="falling-petal"
          style={{
            left: p.left,
            width: p.width,
            height: p.height,
            opacity: p.opacity,
            animationDuration: p.animationDuration,
            animationDelay: p.animationDelay
          }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [viewMode, setViewMode] = useState("shop");
  const [flowers, setFlowers] = useState([]);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isAdminAiOpen, setIsAdminAiOpen] = useState(false);
  
  // State Nhạc Nền Du Dương (Ambient Floral Music)
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef(null);

  // State Bảng Tiện Ích Thông Minh (Smart Floral Hub) & Thanh Tiện Ích Bên Trái (3 gạch)
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [activeToolTab, setActiveToolTab] = useState("scanner");

  // State Xác thực & Phân quyền (Khách hàng vs Quản trị viên)
  const [authToken, setAuthToken] = useState(() => localStorage.getItem("sf_token") || "");
  const [authUser, setAuthUser] = useState(() => {
    try {
      const saved = localStorage.getItem("sf_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authRoleTab, setAuthRoleTab] = useState("customer"); // "customer" | "admin"
  const [authMode, setAuthMode] = useState("login"); // "login" | "register"
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authFullName, setAuthFullName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authAddress, setAuthAddress] = useState("");
  const [authError, setAuthError] = useState("");
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // State Lịch sử đơn hàng của Khách hàng
  const [myOrders, setMyOrders] = useState([]);
  const [isLoadingMyOrders, setIsLoadingMyOrders] = useState(false);

  // State Scanner (Nhận diện hoa)
  const [scanImage, setScanImage] = useState(null);
  const [scanImageName, setScanImageName] = useState("");
  const [scanResult, setScanResult] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const scannerInputRef = useRef(null);

  // State Card Writer (Soạn thiệp AI)
  const [cardOccasion, setCardOccasion] = useState("Sinh nhật");
  const [cardRecipient, setCardRecipient] = useState("Bạn gái");
  const [cardTone, setCardTone] = useState("Ngọt ngào, lãng mạn");
  const [generatedCard, setGeneratedCard] = useState("");
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);

  // State Zodiac
  const [selectedZodiac, setSelectedZodiac] = useState(ZODIAC_DATA[0]);

  // State Order Tracker trong Tiện ích
  const [trackerCode, setTrackerCode] = useState("");
  const [trackerResult, setTrackerResult] = useState(null);
  const [isTrackingOrder, setIsTrackingOrder] = useState(false);

  // State Tìm kiếm & Bộ lọc
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOccasion, setSelectedOccasion] = useState("Tất cả");
  const [selectedPriceRange, setSelectedPriceRange] = useState("all");

  // State Xem Chi Tiết Hoa Trước Khi Mua (Product Detail Modal)
  const [selectedFlowerDetail, setSelectedFlowerDetail] = useState(null);
  const [detailQty, setDetailQty] = useState(1);
  const [activeDetailTab, setActiveDetailTab] = useState(null);

  // Cẩm nang hướng dẫn chăm sóc hoa chuyên nghiệp theo từng loài hoa
  const getFlowerCareTips = (flower) => {
    if (!flower) return [];
    const main = ((flower.main_flowers || "") + " " + (flower.name || "")).toLowerCase();
    if (main.includes("hồng")) {
      return [
        { icon: "💧", title: "Thay nước mỗi ngày", desc: "Dùng nước sạch mát, thêm 1 gói dưỡng hoa hoặc 2-3 giọt nước chanh để nước luôn trong lành." },
        { icon: "✂️", title: "Cắt vát gốc 45°", desc: "Cắt vát cành 1-2cm dưới vòi nước chảy để tránh bọt khí làm tắc mao mạch hút nước." },
        { icon: "🍃", title: "Vặt sạch lá ngập", desc: "Tuốt bỏ hết phần lá ngập dưới nước bình để cuống hoa không bị vi khuẩn phân hủy." },
        { icon: "🌡️", title: "Nhiệt độ lý tưởng", desc: "Đặt hoa nơi mát mẻ 18°C - 24°C, tránh gió quạt hoặc điều hòa thổi trực tiếp." }
      ];
    } else if (main.includes("hướng dương")) {
      return [
        { icon: "💧", title: "Mực nước bình cao", desc: "Hướng dương uống nhiều nước, hãy duy trì mực nước bình ngập 10 - 15cm cành." },
        { icon: "☀️", title: "Ánh sáng tán xạ", desc: "Thích ánh sáng tự nhiên dịu nhẹ buổi sớm, tuyệt đối tránh nắng gắt buổi trưa." },
        { icon: "✂️", title: "Tỉa cành đều đặn", desc: "Cắt vát cuống 1-2 ngày/lần để kích thích nhụy hoa nở bung xòe tròn rực rỡ." },
        { icon: "⏳", title: "Độ bền hoa", desc: "Hoa hướng dương Đà Lạt tươi bền từ 6 - 9 ngày khi được cấp đủ nước." }
      ];
    } else if (main.includes("lan") || main.includes("điệp")) {
      return [
        { icon: "💧", title: "Tưới nhẹ vào gốc", desc: "Tưới ẩm gốc 1-2 lần/tuần, tuyệt đối không xịt đọng nước lên cánh hoa lan." },
        { icon: "🌡️", title: "Không gian thoáng", desc: "Nhiệt độ phòng 20°C - 28°C, tránh ánh nắng chiếu trực tiếp và tránh đĩa hoa quả chín." },
        { icon: "🌿", title: "Dưỡng cành", desc: "Sau khi tàn hoa, cắt cuống cách mắt đốt 2-3cm để cây tiếp tục đâm chồi mới." },
        { icon: "⏳", title: "Độ bền quý tộc", desc: "Lan hồ điệp nhập khẩu có độ bền đỉnh cao từ 3 - 6 tuần tươi thắm." }
      ];
    } else if (main.includes("tulip")) {
      return [
        { icon: "🧊", title: "Thả đá lạnh", desc: "Tulip rất chuộng nước lạnh; thả 1-2 viên đá lạnh vào bình mỗi sáng giúp thân đứng thẳng." },
        { icon: "✂️", title: "Cắt cành thẳng", desc: "Cắt tỉa nhẹ 0.5cm mỗi ngày bằng dao sắc bén để phần cuống không bị úng nhũn." },
        { icon: "☀️", title: "Tránh ethylene", desc: "Để xa hoa quả chín như chuối, táo vì khí ethylene thúc đẩy tulip nhanh bung cánh." },
        { icon: "⏳", title: "Độ bền kiêu sa", desc: "Tulip giữ trọn nét thanh tao kiêu kỳ từ 5 - 8 ngày trong phòng máy lạnh." }
      ];
    } else {
      return [
        { icon: "💧", title: "Thay nước sạch", desc: "Thay nước sạch mỗi ngày, rửa sạch bình cắm để vi khuẩn không sinh sôi." },
        { icon: "✂️", title: "Cắt gốc chéo 45°", desc: "Dùng kéo sắc cắt vát gốc cành 1-2cm mỗi ngày để hoa hút nước tốt nhất." },
        { icon: "🍃", title: "Tỉa bỏ lá ngập", desc: "Tuốt sạch lá dưới mực nước, loại bỏ cánh hoa ngoài dập nếu có." },
        { icon: "☀️", title: "Vị trí đặt hoa", desc: "Để hoa nơi thoáng mát (20°C - 25°C), tránh gió điều hòa và ánh nắng gắt." }
      ];
    }
  };

  // State Admin (Đơn hàng, CRUD Sản phẩm, Biểu đồ thống kê PI 3.1)
  const [adminOrders, setAdminOrders] = useState([]);
  const [adminTab, setAdminTab] = useState("orders"); // "orders" | "products" | "charts"
  const [adminProducts, setAdminProducts] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [statsDays, setStatsDays] = useState(14);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState({
    name: "",
    price: "",
    stock_quantity: "10",
    image_url: "/flowers/flower_01.jpg",
    occasion: "Sinh nhật",
    color_tone: "Hồng Pastel",
    description: "",
  });
  const [productFormError, setProductFormError] = useState("");
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  
  // State Form Đặt hàng
  const [isCheckoutStep, setIsCheckoutStep] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("vietqr");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [cardMessage, setCardMessage] = useState("");
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  // State Chatbot
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Xin chào bạn! Mình là Florist AI - Trợ lý hoa tươi thông minh của tiệm 🌸🌿\nBạn cần tư vấn hoa dịp sinh nhật, kỷ niệm, khai trương? Hãy hỏi mình — sau khi có danh sách gợi ý, bạn chỉ cần nhắn \"mua loại đầu tiên\" để mình mở đúng mục hoa và đặt hàng hộ bạn luôn nhé!"
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [chatImage, setChatImage] = useState(null);
  const [chatImageName, setChatImageName] = useState("");
  const chatFileRef = useRef(null);
  const chatEndRef = useRef(null);

  // State AI Đặt Hàng Hộ & Điều hướng tới mục hoa
  const [lastSuggestedFlowers, setLastSuggestedFlowers] = useState([]);
  const [highlightedFlowerId, setHighlightedFlowerId] = useState(null);
  const [chatOrderDraft, setChatOrderDraft] = useState(null);
  // chatOrderDraft: { step: "ask_qty" | "ask_info", flower, quantity, customerName, customerPhone, deliveryAddress, cardMessage, paymentMethod }
  const [isPlacingChatOrder, setIsPlacingChatOrder] = useState(false);

  // Tự động cuộn khung chat xuống tin nhắn mới nhất
  useEffect(() => {
    if (isChatOpen && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading, chatOrderDraft, isChatOpen]);

  // Chuẩn hóa tiếng Việt không dấu để AI nhận diện ý định chọn hoa & đặt hộ chính xác
  const normalizeViClient = (str) =>
    (str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .trim();

  // Điều hướng thẳng tới mục bó hoa đó trên cửa hàng + phát sáng nổi bật
  const navigateToFlower = (flower, openDetailModal = false) => {
    if (!flower) return;
    setViewMode("shop");
    setSearchTerm("");
    setSelectedPriceRange("all");
    // Chuyển bộ lọc dịp khớp với hoa (hoặc "Tất cả" để luôn thấy rõ bó hoa)
    const occMatch = OCCASIONS.find(
      (o) => o.name !== "Tất cả" && normalizeViClient(flower.occasion || "").includes(normalizeViClient(o.name))
    );
    setSelectedOccasion(occMatch ? occMatch.name : "Tất cả");
    setHighlightedFlowerId(flower.id);

    setTimeout(() => {
      const el = document.getElementById(`flower-card-${flower.id}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      if (openDetailModal) {
        setSelectedFlowerDetail(flower);
        setDetailQty(1);
      }
    }, 140);

    setTimeout(() => {
      setHighlightedFlowerId((curr) => (curr === flower.id ? null : curr));
    }, 5500);
  };

  // Đóng nhanh Modal / Drawer / Florist AI bằng phím Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (isAuthModalOpen) setIsAuthModalOpen(false);
      else if (selectedFlowerDetail) setSelectedFlowerDetail(null);
      else if (isToolsOpen) setIsToolsOpen(false);
      else if (isCartOpen) setIsCartOpen(false);
      else if (isLeftSidebarOpen) setIsLeftSidebarOpen(false);
      else if (isAdminAiOpen) setIsAdminAiOpen(false);
      else if (isChatOpen) setIsChatOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAuthModalOpen, selectedFlowerDetail, isToolsOpen, isCartOpen, isLeftSidebarOpen, isAdminAiOpen, isChatOpen]);

  // Đồng bộ tuyệt đối trạng thái phát/tạm dừng với thẻ <audio> thực tế
  const toggleMusic = (e) => {
    if (e) e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      setIsMusicPlaying(false);
    } else {
      audio.volume = 0.35;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsMusicPlaying(true))
          .catch(() => setIsMusicPlaying(false));
      } else {
        setIsMusicPlaying(!audio.paused);
      }
    }
  };

  // 1. Tải danh sách hoa đang mở bán cho trang khách
  const fetchStoreFlowers = () => {
    fetch(`${BACKEND_URL}/api/flowers/`)
      .then(res => res.json())
      .then(data => setFlowers(Array.isArray(data) ? data : []))
      .catch(err => console.error("Lỗi tải hoa:", err));
  };

  useEffect(() => {
    fetchStoreFlowers();
  }, []);

  // 1b. Khôi phục phiên đăng nhập từ localStorage
  useEffect(() => {
    if (!authToken) return;
    fetch(`${BACKEND_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(res => {
        if (!res.ok) throw new Error("Token hết hạn");
        return res.json();
      })
      .then(data => {
        if (data.user) {
          setAuthUser(data.user);
          localStorage.setItem("sf_user", JSON.stringify(data.user));
          if (data.user.full_name) setCustomerName(prev => prev || data.user.full_name);
          if (data.user.phone) setCustomerPhone(prev => prev || data.user.phone);
          if (data.user.address) setDeliveryAddress(prev => prev || data.user.address);
        }
      })
      .catch(() => {
        setAuthToken("");
        setAuthUser(null);
        localStorage.removeItem("sf_token");
        localStorage.removeItem("sf_user");
      });
  }, [authToken]);

  const openAuthModal = (roleTab = "customer", mode = "login") => {
    setAuthRoleTab(roleTab);
    setAuthMode(roleTab === "admin" ? "login" : mode);
    setAuthError("");
    setIsAuthModalOpen(true);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setIsAuthLoading(true);
    try {
      const isRegister = authRoleTab === "customer" && authMode === "register";
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? {
            full_name: authFullName,
            email: authEmail,
            password: authPassword,
            phone: authPhone,
            address: authAddress
          }
        : {
            email: authEmail,
            password: authPassword,
            expected_role: authRoleTab
          };

      const res = await fetch(`${BACKEND_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.detail || "Không thể đăng nhập. Vui lòng kiểm tra lại thông tin.");
        return;
      }

      setAuthToken(data.access_token);
      setAuthUser(data.user);
      localStorage.setItem("sf_token", data.access_token);
      localStorage.setItem("sf_user", JSON.stringify(data.user));

      if (data.user.full_name) setCustomerName(data.user.full_name);
      if (data.user.phone) setCustomerPhone(data.user.phone);
      if (data.user.address) setDeliveryAddress(data.user.address);

      setIsAuthModalOpen(false);
      setAuthPassword("");

      if (data.user.role === "admin") {
        setViewMode("admin");
      } else {
        setViewMode("shop");
      }
    } catch (err) {
      setAuthError("Lỗi kết nối máy chủ xác thực!");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setAuthToken("");
    setAuthUser(null);
    setAdminOrders([]);
    setMyOrders([]);
    localStorage.removeItem("sf_token");
    localStorage.removeItem("sf_user");
    setViewMode("shop");
    setIsLeftSidebarOpen(false);
  };

  const fillDemoAccount = (role) => {
    setAuthError("");
    if (role === "admin") {
      setAuthRoleTab("admin");
      setAuthMode("login");
      setAuthEmail("admin@smartflower.vn");
      setAuthPassword("admin123");
    } else {
      setAuthRoleTab("customer");
      setAuthMode("login");
      setAuthEmail("khach@smartflower.vn");
      setAuthPassword("khach123");
    }
  };

  // 2. Tải danh sách đơn hàng cho Admin (yêu cầu token Admin)
  const fetchAdminOrders = () => {
    if (!authToken || authUser?.role !== "admin") return;
    fetch(`${BACKEND_URL}/api/orders/`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(res => {
        if (!res.ok) throw new Error("Không có quyền quản trị");
        return res.json();
      })
      .then(data => setAdminOrders(Array.isArray(data) ? data : []))
      .catch(err => console.error("Lỗi tải đơn hàng:", err));
  };

  // 2b. Tải lịch sử đơn hàng của Khách hàng hiện tại
  const fetchMyOrders = () => {
    if (!authToken) return;
    setIsLoadingMyOrders(true);
    fetch(`${BACKEND_URL}/api/orders/my`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(res => res.json())
      .then(data => setMyOrders(Array.isArray(data) ? data : []))
      .catch(err => console.error("Lỗi tải đơn cá nhân:", err))
      .finally(() => setIsLoadingMyOrders(false));
  };

  const fetchAdminProducts = () => {
    if (!authToken || authUser?.role !== "admin") return;
    fetch(`${BACKEND_URL}/api/flowers/admin/all`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(res => (res.ok ? res.json() : []))
      .then(data => setAdminProducts(Array.isArray(data) ? data : []))
      .catch(err => console.error("Lỗi tải danh sách sản phẩm quản trị:", err));
  };

  const fetchAdminStats = (days = statsDays) => {
    if (!authToken || authUser?.role !== "admin") return;
    fetch(`${BACKEND_URL}/api/orders/stats?days=${days}`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(res => (res.ok ? res.json() : null))
      .then(data => setAdminStats(data))
      .catch(err => console.error("Lỗi tải thống kê:", err));
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProductForm({
      name: "",
      price: "",
      stock_quantity: "10",
      image_url: "/flowers/flower_01.jpg",
      occasion: "Sinh nhật",
      color_tone: "Hồng Pastel",
      description: "",
    });
    setProductFormError("");
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setProductFormError("");
    const priceNum = Number(productForm.price);
    const stockNum = Number(productForm.stock_quantity);
    if (!productForm.name.trim()) {
      setProductFormError("Tên sản phẩm hoa không được để trống.");
      return;
    }
    if (isNaN(priceNum) || priceNum <= 0) {
      setProductFormError("Giá bán phải là số lớn hơn 0.");
      return;
    }
    if (isNaN(stockNum) || stockNum < 0) {
      setProductFormError("Số lượng tồn kho phải lớn hơn hoặc bằng 0.");
      return;
    }

    setIsSavingProduct(true);
    try {
      const endpoint = editingProductId
        ? `${BACKEND_URL}/api/flowers/${editingProductId}`
        : `${BACKEND_URL}/api/flowers/`;
      const method = editingProductId ? "PUT" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: productForm.name.trim(),
          price: priceNum,
          stock_quantity: Math.floor(stockNum),
          image_url: (productForm.image_url || "/flowers/flower_01.jpg").trim(),
          occasion: productForm.occasion,
          color_tone: productForm.color_tone.trim(),
          description: productForm.description.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setProductFormError(data.detail || "Không thể lưu sản phẩm hoa.");
        return;
      }
      resetProductForm();
      fetchAdminProducts();
      fetchStoreFlowers();
    } catch {
      setProductFormError("Lỗi kết nối máy chủ khi lưu sản phẩm.");
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleToggleProductActive = async (product) => {
    try {
      if (product.is_active !== false) {
        const res = await fetch(`${BACKEND_URL}/api/flowers/${product.id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!res.ok) {
          alert("Không thể ẩn sản phẩm này!");
          return;
        }
      } else {
        const res = await fetch(`${BACKEND_URL}/api/flowers/${product.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ is_active: true }),
        });
        if (!res.ok) {
          alert("Không thể khôi phục sản phẩm này!");
          return;
        }
      }
      fetchAdminProducts();
      fetchStoreFlowers();
    } catch {
      alert("Lỗi kết nối khi cập nhật trạng thái sản phẩm!");
    }
  };

  useEffect(() => {
    if (viewMode === "admin") {
      setIsChatOpen(false);
      if (authUser?.role !== "admin") {
        setViewMode("shop");
        openAuthModal("admin", "login");
      } else {
        fetchAdminOrders();
        fetchAdminProducts();
        fetchAdminStats(statsDays);
      }
    } else if (viewMode === "myOrders") {
      setIsAdminAiOpen(false);
      if (!authUser) {
        setViewMode("shop");
        openAuthModal("customer", "login");
      } else {
        fetchMyOrders();
      }
    } else {
      setIsAdminAiOpen(false);
    }
  }, [viewMode, authUser, authToken, statsDays]);

  // 3. Đổi trạng thái đơn hàng (Admin — tự động trừ/hoàn tồn kho & cập nhật thống kê)
  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/${orderId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        alert(errData.detail || "Không có quyền cập nhật trạng thái!");
        return;
      }
      fetchAdminOrders();
      fetchAdminProducts();
      fetchStoreFlowers();
      fetchAdminStats(statsDays);
    } catch (err) {
      alert("Lỗi khi cập nhật trạng thái!");
    }
  };

  // 4. Giỏ hàng
  const addToCart = (flower) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === flower.id);
      if (existing) {
        return prev.map(item => item.id === flower.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { ...flower, qty: 1 }];
    });
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const totalCartPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  // 5. Xử lý định dạng văn bản (Loại bỏ triệt để mọi dấu ** và in đậm bằng màu mận quý phái)
  const renderFormattedText = (text) => {
    if (!text) return "";
    const cleanStr = text.replace(/##/g, "").trim();
    const lines = cleanStr.split("\n");
    return lines.map((line, lIdx) => {
      if (line.includes("**")) {
        const parts = line.split(/(\*\*.*?\*\*)/g);
        return (
          <p key={lIdx} style={{ margin: "4px 0", lineHeight: "1.6" }}>
            {parts.map((part, pIdx) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return (
                  <strong key={pIdx} style={{ color: "#be123c", fontWeight: "700" }}>
                    {part.slice(2, -2)}
                  </strong>
                );
              }
              return part.replace(/\*\*/g, "");
            })}
          </p>
        );
      }
      return (
        <p key={lIdx} style={{ margin: "4px 0", lineHeight: "1.6" }}>
          {line.replace(/\*\*/g, "")}
        </p>
      );
    });
  };

  // Phân tích sắc độ màu cánh hoa thực tế trên ảnh bằng Canvas (HSV)
  const analyzeFlowerImage = (dataUrl, fileName = "") => {
    return new Promise((resolve) => {
      const cleanName = (fileName || "").replace(/\.[^/.]+$/, "");
      if (!dataUrl) {
        resolve({ filename: cleanName, dominant_color: "unknown", palette: {} });
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const size = 64;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, size, size);
          const { data } = ctx.getImageData(0, 0, size, size);

          const counts = { red: 0, pink: 0, orange: 0, yellow: 0, blue: 0, purple: 0, white: 0 };
          let coloredTotal = 0;
          let whiteTotal = 0;

          // Tập trung vùng trung tâm (15%..85%) nơi bó hoa nổi bật nhất
          const start = Math.floor(size * 0.15);
          const end = Math.ceil(size * 0.85);
          for (let y = start; y < end; y++) {
            for (let x = start; x < end; x++) {
              const i = (y * size + x) * 4;
              const r = data[i] / 255;
              const g = data[i + 1] / 255;
              const b = data[i + 2] / 255;
              const max = Math.max(r, g, b);
              const min = Math.min(r, g, b);
              const d = max - min;
              const v = max;
              const s = max === 0 ? 0 : d / max;

              if (v < 0.16) continue; // bóng tối
              if (s < 0.15 && v > 0.78) {
                counts.white++;
                whiteTotal++;
                continue;
              }
              if (s < 0.18) continue; // nền xám / giấy gói

              let h = 0;
              if (d !== 0) {
                if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
                else if (max === g) h = ((b - r) / d + 2) * 60;
                else h = ((r - g) / d + 4) * 60;
              }

              // Bỏ qua sắc xanh lá cây của lá/cành (72..165)
              if (h >= 72 && h <= 165) continue;

              coloredTotal++;
              if (h >= 340 || h < 14) {
                if (v > 0.72 && s < 0.52) counts.pink++;
                else counts.red++;
              } else if (h >= 14 && h < 40) {
                if (v > 0.75 && s < 0.45) counts.pink++;
                else counts.orange++;
              } else if (h >= 40 && h < 72) {
                counts.yellow++;
              } else if (h >= 165 && h < 255) {
                counts.blue++;
              } else if (h >= 255 && h < 312) {
                counts.purple++;
              } else {
                counts.pink++;
              }
            }
          }

          let dominant = "mixed";
          if (coloredTotal < 45 && whiteTotal > 80) {
            dominant = "white";
          } else if (coloredTotal > 0) {
            const ranked = ["red", "pink", "yellow", "orange", "blue", "purple"]
              .map((k) => [k, counts[k]])
              .sort((a, b) => b[1] - a[1]);
            dominant = ranked[0][1] > 0 ? ranked[0][0] : "white";
          }

          resolve({
            filename: cleanName,
            dominant_color: dominant,
            palette: counts,
          });
        } catch {
          resolve({ filename: cleanName, dominant_color: "unknown", palette: {} });
        }
      };
      img.onerror = () => resolve({ filename: cleanName, dominant_color: "unknown", palette: {} });
      img.src = dataUrl;
    });
  };

  // 6a. Helper khởi tạo đặt hàng hộ qua Florist AI + tự động mở đúng mục hoa
  const startChatOrderForFlower = (flower, initialQty = null, appendUserEcho = null) => {
    if (!flower) return;
    navigateToFlower(flower, false);

    const maxStock = Number(flower.stock_quantity ?? 20);
    if (maxStock <= 0) {
      const msgs = [];
      if (appendUserEcho) msgs.push({ sender: "user", text: appendUserEcho });
      msgs.push({
        sender: "bot",
        text: `Tiếc quá! Mẫu ${flower.name} hiện tạm hết hàng trong kho. Bạn chọn mẫu hoa khác trong danh sách gợi ý để mình đặt hộ nhé! 🌸`,
      });
      setMessages((prev) => [...prev, ...msgs]);
      return;
    }

    const baseDraft = {
      flower,
      quantity: 1,
      customerName: authUser?.full_name || customerName || "",
      customerPhone: authUser?.phone || customerPhone || "",
      deliveryAddress: authUser?.address || deliveryAddress || "",
      cardMessage: cardMessage || "",
      paymentMethod: "vietqr",
    };

    const msgs = [];
    if (appendUserEcho) msgs.push({ sender: "user", text: appendUserEcho });

    if (initialQty && initialQty >= 1) {
      if (initialQty > maxStock) {
        setChatOrderDraft({ ...baseDraft, step: "ask_qty" });
        msgs.push({
          sender: "bot",
          text: `Mình đã mở đúng mục **${flower.name}** trên trang cho bạn xem rồi ạ! Hiện kho chỉ còn **${maxStock} bó**, bạn muốn đặt bao nhiêu bó (tối đa ${maxStock})?`,
          focusFlower: flower,
          quickQty: true,
        });
      } else {
        const draftReady = { ...baseDraft, quantity: initialQty, step: "ask_info" };
        setChatOrderDraft(draftReady);
        const total = flower.price * initialQty;
        msgs.push({
          sender: "bot",
          text:
            `Dạ mình đã chọn **${initialQty} × ${flower.name}** (Tổng: **${total.toLocaleString("vi-VN")} đ**) và đưa bạn tới đúng mục bó hoa này trên trang rồi ạ! 🌸\n\n` +
            `Bạn có thể **nhắn thông tin trực tiếp** (ví dụ: \`Nguyễn Lan, 0988123456, Đường Z115 Thái Nguyên, Chúc mẹ sinh nhật vui vẻ\`) **hoặc kiểm tra & bấm xác nhận ở phiếu đặt nhanh ngay bên dưới** nhé!`,
          focusFlower: flower,
        });
      }
    } else {
      setChatOrderDraft({ ...baseDraft, step: "ask_qty" });
      msgs.push({
        sender: "bot",
        text:
          `Dạ mình đã chọn giúp bạn **${flower.name}** (giá **${flower.price.toLocaleString("vi-VN")} đ**, còn **${maxStock} bó**) và đã tự động đưa bạn tới đúng mục bó hoa này trên cửa hàng để xem kỹ hơn rồi ạ! 🌸\n\n` +
          `Bạn muốn đặt **số lượng bao nhiêu bó** ạ?`,
        focusFlower: flower,
        quickQty: true,
      });
    }
    setMessages((prev) => [...prev, ...msgs]);
  };

  // 6b. Chốt đơn hàng thật qua API từ Florist AI
  const submitChatOrder = async (draftToSubmit) => {
    if (!draftToSubmit || !draftToSubmit.flower) return;
    const name = (draftToSubmit.customerName || "").trim();
    const phone = (draftToSubmit.customerPhone || "").trim();
    const addr = (draftToSubmit.deliveryAddress || "").trim();
    const qty = Math.max(1, Number(draftToSubmit.quantity) || 1);

    if (!name || !phone || !addr) {
      const missing = [];
      if (!name) missing.push("Họ tên người nhận");
      if (!phone) missing.push("Số điện thoại");
      if (!addr) missing.push("Địa chỉ giao hoa");
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: `Mình vẫn còn thiếu: **${missing.join(", ")}**. Bạn bổ sung vào phiếu bên dưới hoặc nhắn thêm cho mình để hoàn tất đơn hàng nhé!`,
        },
      ]);
      return;
    }

    setIsPlacingChatOrder(true);
    const totalAmount = draftToSubmit.flower.price * qty;
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          customer_name: name,
          customer_phone: phone,
          delivery_address: addr,
          card_message: (draftToSubmit.cardMessage || "").trim(),
          total_amount: totalAmount,
          items: [
            {
              flower_id: draftToSubmit.flower.id,
              flower_name: draftToSubmit.flower.name,
              price: draftToSubmit.flower.price,
              quantity: qty,
            },
          ],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            sender: "bot",
            text: `Ôi chưa thể tạo đơn hàng lúc này: ${data.detail || "Vui lòng kiểm tra lại thông tin và thử lại nhé!"}`,
          },
        ]);
        return;
      }

      setChatOrderDraft(null);
      fetchStoreFlowers();
      if (authUser) fetchMyOrders();

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: `🎉 **Đặt hàng thành công!** Florist AI đã tạo đơn **${data.order_code}** giúp bạn rồi ạ!`,
          orderReceipt: {
            order_code: data.order_code,
            flower_name: draftToSubmit.flower.name,
            quantity: qty,
            total_amount: totalAmount,
            customer_name: name,
            customer_phone: phone,
            delivery_address: addr,
            card_message: (draftToSubmit.cardMessage || "").trim(),
            payment_method: draftToSubmit.paymentMethod || "vietqr",
          },
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "Lỗi kết nối máy chủ khi tạo đơn hàng. Bạn thử bấm xác nhận lại sau ít giây nhé!",
        },
      ]);
    } finally {
      setIsPlacingChatOrder(false);
    }
  };

  // 6c. Bóc tách thông tin giao nhận nếu khách nhắn tự nhiên trong chat
  const extractOrderInfoFromText = (rawText, currentDraft) => {
    const updated = { ...currentDraft };
    const text = (rawText || "").trim();
    const norm = normalizeViClient(text);

    // Phương thức thanh toán
    if (/(cod|tien mat|khi nhan)/.test(norm)) updated.paymentMethod = "cod";
    else if (/(vietqr|chuyen khoan|qr|ngan hang)/.test(norm)) updated.paymentMethod = "vietqr";

    // Số điện thoại (9-11 chữ số bắt đầu bằng 0 hoặc +84)
    const phoneMatch = text.match(/(?:\+84|0)[\d.\-\s]{8,12}\d/);
    if (phoneMatch) {
      updated.customerPhone = phoneMatch[0].replace(/[^\d+]/g, "");
    }

    // Nếu khách gõ ngăn cách bằng dấu phẩy / gạch ngang / xuống dòng: Tên, SĐT, Địa chỉ, Lời chúc
    const segments = text
      .split(/[,;\n|]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (segments.length >= 2) {
      const nonPhoneSegs = [];
      for (const seg of segments) {
        const sNorm = normalizeViClient(seg);
        if (phoneMatch && seg.replace(/[^\d+]/g, "").includes(updated.customerPhone)) {
          const rest = seg.replace(phoneMatch[0], "").replace(/^(sdt|so dien thoai|dien thoai|phone)[:\s-]*/i, "").trim();
          if (rest && !updated.customerName && rest.length <= 40) updated.customerName = rest;
          continue;
        }
        if (/^(cod|vietqr|chuyen khoan|tien mat)$/i.test(sNorm)) continue;
        if (/^(loi chuc|thiep|ghi thiep)[:\s-]/i.test(sNorm)) {
          updated.cardMessage = seg.replace(/^[^:]+:\s*/, "").trim();
          continue;
        }
        if (/^(dia chi|giao toi|giao den|dc)[:\s-]/i.test(sNorm)) {
          updated.deliveryAddress = seg.replace(/^[^:]+:\s*/, "").trim();
          continue;
        }
        if (/^(ten|ho ten|nguoi nhan)[:\s-]/i.test(sNorm)) {
          updated.customerName = seg.replace(/^[^:]+:\s*/, "").trim();
          continue;
        }
        nonPhoneSegs.push(seg);
      }

      // Khi khách chủ động nhắn đầy đủ nhiều trường cách nhau bằng dấu phẩy (Tên, SĐT, Địa chỉ, Lời chúc)
      // thì ưu tiên ghi đè theo đúng thông tin khách vừa nhập thay vì giữ giá trị điền sẵn từ tài khoản
      if (nonPhoneSegs.length >= 2) {
        updated.customerName = nonPhoneSegs.shift();
        updated.deliveryAddress = nonPhoneSegs.shift();
        if (nonPhoneSegs.length > 0) {
          updated.cardMessage = nonPhoneSegs.join(", ");
        }
      } else if (nonPhoneSegs.length === 1) {
        if (!updated.customerName) updated.customerName = nonPhoneSegs[0];
        else if (!updated.deliveryAddress) updated.deliveryAddress = nonPhoneSegs[0];
        else updated.cardMessage = nonPhoneSegs[0];
      }
    } else if (!phoneMatch) {
      // Nhắn từng trường một
      if (!updated.customerName) updated.customerName = text;
      else if (!updated.deliveryAddress) updated.deliveryAddress = text;
      else if (!updated.cardMessage) updated.cardMessage = text;
    }

    return updated;
  };

  // 6d. Nhận diện ý định chọn mẫu hoa từ danh sách gợi ý (ví dụ: "mua loại đầu tiên", "chọn bó số 2")
  const detectFlowerSelectionIntent = (rawText) => {
    const norm = normalizeViClient(rawText);
    const hasBuyVerb = /(mua|dat|chon|lay|chot|order|them)/.test(norm);
    const hasOrdinal =
      /(dau tien|thu nhat|thu 1|so 1|loai 1|bo 1|mau 1|cai dau|loai dau|bo dau|mau dau|thu hai|thu 2|so 2|loai 2|bo 2|mau 2|thu ba|thu 3|so 3|loai 3|bo 3|mau 3|cuoi cung|loai cuoi|bo cuoi)/.test(
        norm
      );

    // Trích số lượng nếu khách nói kèm (vd: "mua 2 bó đầu tiên", "đặt 3 bó số 2")
    let qty = null;
    const qtyMatch = norm.match(/(?:mua|dat|lay|chon|order)\s*(\d{1,2})\s*(?:bo|gio|lang|ke|binh|hop|cai)?\b/);
    if (qtyMatch) {
      const parsed = parseInt(qtyMatch[1], 10);
      if (parsed >= 1 && parsed <= 50) qty = parsed;
    }

    if (hasOrdinal && lastSuggestedFlowers.length > 0) {
      let idx = -1;
      if (/(dau tien|thu nhat|thu 1|so 1|loai 1|bo 1|mau 1|cai dau|loai dau|bo dau|mau dau)/.test(norm)) idx = 0;
      else if (/(thu hai|thu 2|so 2|loai 2|bo 2|mau 2)/.test(norm)) idx = 1;
      else if (/(thu ba|thu 3|so 3|loai 3|bo 3|mau 3)/.test(norm)) idx = 2;
      else if (/(cuoi cung|loai cuoi|bo cuoi)/.test(norm)) idx = lastSuggestedFlowers.length - 1;

      if (idx >= 0 && lastSuggestedFlowers[idx]) {
        return { flower: lastSuggestedFlowers[idx], qty };
      }
    }

    // Hoặc khách gọi đích danh tên bó hoa kèm động từ mua/đặt
    if (hasBuyVerb && flowers.length > 0) {
      const sortedFlowers = [...flowers].sort((a, b) => (b.name || "").length - (a.name || "").length);
      for (const f of sortedFlowers) {
        const fNorm = normalizeViClient(f.name);
        if (fNorm.length >= 6 && norm.includes(fNorm)) {
          return { flower: f, qty };
        }
      }
    }

    return null;
  };

  // 6. Gửi tin nhắn tới AI Chatbot (tích hợp đặt hàng hộ đa lượt + mở đúng mục hoa)
  const handleSendMessage = async (customText = null) => {
    const textToSend = customText || inputMessage;
    const imgToSend = chatImage;
    const imgNameToSend = chatImageName;
    if (!textToSend.trim() && !imgToSend) return;
    if (isLoading || isPlacingChatOrder) return;

    const cleanUserText =
      textToSend.trim() || (imgToSend ? "Nhờ shop nhận diện giúp mình bông hoa trong ảnh này nhé! 🌸" : "");
    const norm = normalizeViClient(cleanUserText);

    // Clear input immediately
    if (!customText) setInputMessage("");
    setChatImage(null);
    setChatImageName("");
    if (chatFileRef.current) chatFileRef.current.value = "";

    // A. Xử lý khi đang trong phiên ĐẶT HÀNG HỘ (không gửi ảnh)
    if (!imgToSend && chatOrderDraft) {
      // Hủy quy trình đặt hộ nếu khách đổi ý
      if (/^(huy|thoi|khong mua nua|bo qua|chon lai|huy don|cancel)/.test(norm)) {
        setChatOrderDraft(null);
        setMessages((prev) => [
          ...prev,
          { sender: "user", text: cleanUserText },
          {
            sender: "bot",
            text: "Dạ mình đã hủy phiếu đặt tạm cho bạn rồi ạ! Bạn muốn xem mẫu hoa khác hay cần tư vấn dịp nào cứ nhắn mình nhé 🌸",
          },
        ]);
        return;
      }

      // Nếu khách hỏi chuyển sang chọn mẫu hoa khác
      const switchPick = detectFlowerSelectionIntent(cleanUserText);
      if (switchPick) {
        startChatOrderForFlower(switchPick.flower, switchPick.qty, cleanUserText);
        return;
      }

      // Bước 1: Đang hỏi SỐ LƯỢNG
      if (chatOrderDraft.step === "ask_qty") {
        const wordNums = { mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10 };
        let parsedQty = null;
        const digitMatch = norm.match(/\b(\d{1,2})\b/);
        if (digitMatch) {
          parsedQty = parseInt(digitMatch[1], 10);
        } else {
          for (const [w, val] of Object.entries(wordNums)) {
            if (new RegExp(`\\b${w}\\b`).test(norm)) {
              parsedQty = val;
              break;
            }
          }
        }

        if (parsedQty !== null) {
          const maxStock = Number(chatOrderDraft.flower.stock_quantity ?? 20);
          if (parsedQty < 1 || parsedQty > maxStock) {
            setMessages((prev) => [
              ...prev,
              { sender: "user", text: cleanUserText },
              {
                sender: "bot",
                text: `Hiện mẫu **${chatOrderDraft.flower.name}** đang có sẵn **${maxStock} bó**. Bạn chọn số lượng từ 1 đến ${maxStock} giúp mình nhé!`,
                quickQty: true,
              },
            ]);
            return;
          }
          const nextDraft = { ...chatOrderDraft, quantity: parsedQty, step: "ask_info" };
          setChatOrderDraft(nextDraft);
          const total = chatOrderDraft.flower.price * parsedQty;
          setMessages((prev) => [
            ...prev,
            { sender: "user", text: cleanUserText },
            {
              sender: "bot",
              text:
                `Tuyệt vời! Mình đã ghi nhận **${parsedQty} × ${chatOrderDraft.flower.name}** — Tổng cộng: **${total.toLocaleString("vi-VN")} đ**.\n\n` +
                `Bạn hãy **nhắn thông tin giao hàng** theo mẫu: \`Họ tên, SĐT, Địa chỉ, Lời chúc\` **hoặc điền & bấm xác nhận ngay trên phiếu bên dưới** nhé!`,
            },
          ]);
          return;
        }
      }

      // Bước 2: Đang thu thập THÔNG TIN GIAO HÀNG
      if (chatOrderDraft.step === "ask_info") {
        // Nếu khách nhắn "xác nhận" / "đặt luôn" / "ok" khi đã đủ thông tin
        if (/^(xac nhan|dat luon|ok|chot don|dong y)/.test(norm)) {
          setMessages((prev) => [...prev, { sender: "user", text: cleanUserText }]);
          await submitChatOrder(chatOrderDraft);
          return;
        }

        const updatedDraft = extractOrderInfoFromText(cleanUserText, chatOrderDraft);
        const infoChanged =
          updatedDraft.customerName !== chatOrderDraft.customerName ||
          updatedDraft.customerPhone !== chatOrderDraft.customerPhone ||
          updatedDraft.deliveryAddress !== chatOrderDraft.deliveryAddress ||
          updatedDraft.cardMessage !== chatOrderDraft.cardMessage ||
          updatedDraft.paymentMethod !== chatOrderDraft.paymentMethod;

        if (infoChanged) {
          setChatOrderDraft(updatedDraft);
          setMessages((prev) => [...prev, { sender: "user", text: cleanUserText }]);
          if (updatedDraft.customerName && updatedDraft.customerPhone && updatedDraft.deliveryAddress) {
            await submitChatOrder(updatedDraft);
          } else {
            const missing = [];
            if (!updatedDraft.customerName) missing.push("Họ tên người nhận");
            if (!updatedDraft.customerPhone) missing.push("Số điện thoại");
            if (!updatedDraft.deliveryAddress) missing.push("Địa chỉ giao hoa");
            setMessages((prev) => [
              ...prev,
              {
                sender: "bot",
                text: `Mình đã lưu thông tin bạn vừa gửi rồi ạ! Bạn vui lòng bổ sung thêm **${missing.join(", ")}** (nhắn trực tiếp hoặc điền vào phiếu bên dưới) để mình chốt đơn ngay nhé 🌸`,
              },
            ]);
          }
          return;
        }
      }
    }

    // B. Nhận diện khách chọn mua bó hoa từ danh sách vừa gợi ý (vd: "mình muốn mua loại đầu tiên")
    if (!imgToSend) {
      const picked = detectFlowerSelectionIntent(cleanUserText);
      if (picked) {
        startChatOrderForFlower(picked.flower, picked.qty, cleanUserText);
        return;
      }
    }

    // C. Luồng tư vấn / nhận diện / hỏi đáp thông thường qua Backend AI
    const userMsg = {
      sender: "user",
      text: cleanUserText,
      image: imgToSend
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const imageMeta = imgToSend ? await analyzeFlowerImage(imgToSend, imgNameToSend) : null;
      const res = await fetch(`${BACKEND_URL}/api/chat/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          mode: imgToSend ? "identify_flower" : "chat",
          message: userMsg.text,
          image_base64: imgToSend,
          image_meta: imageMeta
        })
      });
      const data = await res.json();
      const replyText = data.reply || "Xin lỗi bạn, Florist AI tạm thời chưa phản hồi được. Bạn thử lại giúp mình nhé!";

      // Ghi nhớ danh sách hoa gợi ý mới nhất để khách có thể nhắn "mua loại đầu tiên" / "chọn bó số 2"
      const tagMatch = replyText.match(/\[SUGGESTED_FLOWERS:\s*([\d,\s]+)\]/);
      if (tagMatch && flowers.length > 0) {
        const ids = tagMatch[1]
          .split(",")
          .map((id) => parseInt(id.trim(), 10))
          .filter((id) => !isNaN(id));
        const matched = ids.map((id) => flowers.find((f) => f.id === id)).filter(Boolean);
        if (matched.length > 0) {
          setLastSuggestedFlowers(matched);
        }
      }

      setMessages((prev) => [...prev, { sender: "bot", text: replyText }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "Ôi, không thể kết nối tới máy chủ AI. Bạn kiểm tra kết nối mạng và thử lại nhé!"
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // 7. Nhận diện ảnh hoa trong Bảng Tiện Ích
  const handleScanFlower = async () => {
    if (!scanImage) {
      alert("Vui lòng tải lên một bức ảnh hoa cần nhận diện!");
      return;
    }
    setIsScanning(true);
    setScanResult("");
    try {
      const imageMeta = await analyzeFlowerImage(scanImage, scanImageName);
      const res = await fetch(`${BACKEND_URL}/api/chat/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "identify_flower",
          message: "Hãy nhận diện chi tiết loài hoa trong ảnh này: Tên hoa là gì, biểu tượng và ý nghĩa cảm xúc, kèm lời khuyên chăm sóc ngắn gọn. Gợi ý 1-2 mẫu hoa tương tự của shop.",
          image_base64: scanImage,
          image_meta: imageMeta
        })
      });
      const data = await res.json();
      setScanResult(data.reply || "Không thể phân tích ảnh lúc này, bạn thử lại nhé!");
    } catch (err) {
      setScanResult("Không thể nhận diện lúc này, bạn thử lại sau ít giây nhé!");
    } finally {
      setIsScanning(false);
    }
  };

  // 8. Soạn thiệp AI trong Bảng Tiện Ích
  const handleGenerateCard = async () => {
    setIsGeneratingCard(true);
    try {
      const recipientClean = (cardRecipient || "").trim() || "người thương";
      const prompt = `Bạn là chuyên gia viết lời chúc thiệp tặng hoa. Hãy viết 2 mẫu lời chúc thật ngọt ngào, tinh tế, giàu cảm xúc cho dịp [${cardOccasion}], người nhận là [${recipientClean}], phong cách [${cardTone}]. Viết súc tích, chạm tới trái tim (mỗi mẫu 2-3 câu). Tuyệt đối không kèm thẻ gợi ý hoa.`;
      const res = await fetch(`${BACKEND_URL}/api/chat/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "card_writer",
          message: prompt,
          card_params: {
            occasion: cardOccasion,
            recipient: recipientClean,
            tone: cardTone
          }
        })
      });
      const data = await res.json();
      const cleanedCard = (data.reply || "")
        .replace(/\[SUGGESTED_FLOWERS:\s*[\d,\s]+\]/g, "")
        .trim();
      setGeneratedCard(cleanedCard || "Chúc bạn một ngày luôn ngập tràn hoa thơm, niềm vui và hạnh phúc viên mãn!");
    } catch (err) {
      setGeneratedCard("Chúc bạn một ngày luôn ngập tràn hoa thơm, niềm vui và hạnh phúc viên mãn!");
    } finally {
      setIsGeneratingCard(false);
    }
  };

  // 9. Tra cứu đơn hàng nhanh trong Bảng Tiện Ích
  const handleTrackOrder = async () => {
    if (!trackerCode.trim()) {
      alert("Vui lòng nhập mã đơn hàng (ví dụ: DH-2881)!");
      return;
    }
    setIsTrackingOrder(true);
    setTrackerResult(null);
    try {
      const codeClean = trackerCode.trim().toUpperCase();
      const res = await fetch(`${BACKEND_URL}/api/orders/track/${encodeURIComponent(codeClean)}`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      if (res.ok) {
        const found = await res.json();
        setTrackerResult(found);
      } else {
        setTrackerResult({ notFound: true, code: codeClean });
      }
    } catch (err) {
      alert("Lỗi khi kết nối máy chủ tra cứu!");
    } finally {
      setIsTrackingOrder(false);
    }
  };

  // 10. Đặt hàng
  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !deliveryAddress) {
      alert("Vui lòng nhập đầy đủ Tên, SĐT và Địa chỉ giao hoa!");
      return;
    }

    setIsSubmittingOrder(true);
    const orderPayload = {
      customer_name: customerName,
      customer_phone: customerPhone,
      delivery_address: deliveryAddress,
      card_message: cardMessage,
      total_amount: totalCartPrice,
      items: cart.map(item => ({
        flower_id: item.id,
        flower_name: item.name,
        price: item.price,
        quantity: item.qty
      }))
    };

    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload)
      });
      const data = await res.json();
      setOrderSuccess({ ...data, method: paymentMethod });
      setCart([]);
    } catch (err) {
      alert("Lỗi khi gửi đơn hàng!");
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Lọc sản phẩm
  const filteredFlowers = flowers.filter(f => {
    const term = searchTerm.toLowerCase();
    const matchSearch = f.name.toLowerCase().includes(term) ||
                        (f.meaning && f.meaning.toLowerCase().includes(term)) ||
                        (f.main_flowers && f.main_flowers.toLowerCase().includes(term));
    const matchOccasion = selectedOccasion === "Tất cả" || (f.occasion && f.occasion.includes(selectedOccasion));
    let matchPrice = true;
    if (selectedPriceRange === "under500") matchPrice = f.price < 500000;
    else if (selectedPriceRange === "500to700") matchPrice = f.price >= 500000 && f.price <= 700000;
    else if (selectedPriceRange === "above700") matchPrice = f.price > 700000;
    return matchSearch && matchOccasion && matchPrice;
  });

  return (
    <div>
      {/* 0. AUDIO ELEMENT PHÁT BÀI CHĂM HOA - MONO */}
      <audio
        ref={audioRef}
        src="/cham-hoa-mono.m4a"
        loop
        preload="auto"
        onPlay={() => setIsMusicPlaying(true)}
        onPause={() => setIsMusicPlaying(false)}
        onEnded={() => setIsMusicPlaying(false)}
        onError={() => setIsMusicPlaying(false)}
      />

      {/* 1. TOP ANNOUNCEMENT BAR */}
      <div className="announcement-bar">
        <span><strong>Smart Flower</strong> — Giao hoa tươi hỏa tốc 60 phút nội thành</span>
        <span style={{ opacity: 0.45 }}>•</span>
        <span>Tặng kèm thiệp thiết kế & Trợ lý AI tư vấn 24/7</span>
      </div>

      {/* 2. HEADER (THANH 3 GẠCH BÊN TAY TRÁI + LOGO THANH LỊCH) */}
      <header className="header">
        <div className="container header-content">
          <div className="header-left-group">
            {/* NÚT 3 GẠCH BÊN TAY TRÁI MỞ THANH TIỆN ÍCH */}
            <button
              className={`hamburger-menu-btn ${isLeftSidebarOpen ? 'active' : ''}`}
              onClick={() => setIsLeftSidebarOpen(!isLeftSidebarOpen)}
              title="Mở thanh tiện ích AI"
              aria-label="Mở thanh tiện ích"
            >
              <Menu size={20} strokeWidth={2.1} />
            </button>

            <a href="#" className="logo" onClick={(e) => { e.preventDefault(); setViewMode("shop"); }}>
              <div className="logo-badge">
                <Flower2 size={21} color="#9f2c48" strokeWidth={1.8} />
              </div>
              <div>
                <div className="logo-title">Smart Flower</div>
                <div className="logo-subtitle">Botanical & AI Studio</div>
              </div>
            </a>
          </div>

          <div className="header-actions">
            {/* NÚT BẬT / TẮT NHẠC CHĂM HOA TRÊN HEADER */}
            <button 
              className="music-header-btn"
              onClick={toggleMusic}
              title={isMusicPlaying ? "Tạm dừng bài Chăm Hoa" : "Phát bài Chăm Hoa"}
            >
              {isMusicPlaying ? <Volume2 size={16} color="#8f233d" /> : <VolumeX size={16} />}
              <span>Chăm Hoa</span>
              <div className="soundwave-bars">
                <div className={`soundwave-bar ${isMusicPlaying ? 'playing' : ''}`}></div>
                <div className={`soundwave-bar ${isMusicPlaying ? 'playing' : ''}`}></div>
                <div className={`soundwave-bar ${isMusicPlaying ? 'playing' : ''}`}></div>
                <div className={`soundwave-bar ${isMusicPlaying ? 'playing' : ''}`}></div>
              </div>
            </button>

            {/* KHU VỰC TÀI KHOẢN & PHÂN QUYỀN (KHÁCH HÀNG / QUẢN TRỊ VIÊN) */}
            {!authUser ? (
              <button
                className="cart-btn auth-header-btn"
                onClick={() => openAuthModal("customer", "login")}
              >
                <User size={16} />
                <span>Đăng nhập</span>
              </button>
            ) : authUser.role === "admin" ? (
              <>
                <button
                  className="cart-btn"
                  style={{ background: viewMode === "admin" ? "#fff1f5" : "#ffffff", color: "#8f233d" }}
                  onClick={() => setViewMode(viewMode === "admin" ? "shop" : "admin")}
                >
                  {viewMode === "admin" ? <Store size={16} /> : <ShieldCheck size={16} />}
                  <span>{viewMode === "admin" ? "Cửa Hàng" : "Quản Trị"}</span>
                </button>
                <button
                  className="cart-btn logout-icon-btn"
                  onClick={handleLogout}
                  title={`Đăng xuất (${authUser.full_name})`}
                >
                  <LogOut size={15} />
                  <span>Đăng xuất</span>
                </button>
              </>
            ) : (
              <>
                <button
                  className="cart-btn"
                  style={{ background: viewMode === "myOrders" ? "#fff1f5" : "#ffffff", color: "#8f233d" }}
                  onClick={() => setViewMode(viewMode === "myOrders" ? "shop" : "myOrders")}
                  title="Xem lịch sử đơn hàng của bạn"
                >
                  <User size={15} />
                  <span>{authUser.full_name}</span>
                </button>
                <button
                  className="cart-btn logout-icon-btn"
                  onClick={handleLogout}
                  title="Đăng xuất tài khoản"
                >
                  <LogOut size={15} />
                </button>
              </>
            )}

            {/* NÚT GIỎ HÀNG */}
            {viewMode !== "admin" && (
              <button className="cart-btn" onClick={() => { setIsCartOpen(true); setIsCheckoutStep(false); setOrderSuccess(null); }}>
                <ShoppingBag size={16} />
                <span>Giỏ Hàng</span>
                {cart.length > 0 && <span className="badge">{cart.reduce((s, i) => s + i.qty, 0)}</span>}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* THANH TIỆN ÍCH TRƯỢT TỪ BÊN TAY TRÁI (LEFT UTILITY DRAWER) */}
      {isLeftSidebarOpen && (
        <div className="left-drawer-backdrop" onClick={() => setIsLeftSidebarOpen(false)} />
      )}
      <aside className={`left-utility-drawer ${isLeftSidebarOpen ? 'open' : ''}`} aria-label="Thanh tiện ích Smart Flower">
        <div className="left-drawer-header">
          <div className="left-drawer-brand">
            <div className="left-drawer-logo-icon">
              <Flower2 size={20} color="#9f2c48" strokeWidth={1.8} />
            </div>
            <div>
              <div className="left-drawer-title">Smart Flower</div>
              <div className="left-drawer-sub">Tiện Ích Thông Minh</div>
            </div>
          </div>
          <button
            className="left-drawer-close"
            onClick={() => setIsLeftSidebarOpen(false)}
            aria-label="Đóng thanh tiện ích"
          >
            <X size={18} />
          </button>
        </div>

        <div className="left-drawer-body">
          {/* THẺ TÀI KHOẢN TRONG THANH BÊN TRÁI */}
          <div className="left-drawer-account-box">
            {authUser ? (
              <div className="left-drawer-user-info">
                <div className="left-drawer-user-avatar">
                  {authUser.role === "admin" ? <ShieldCheck size={18} /> : <User size={18} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="left-drawer-user-name">{authUser.full_name}</div>
                  <div className="left-drawer-user-role">
                    {authUser.role === "admin" ? "Quản trị viên hệ thống" : "Khách hàng thành viên"}
                  </div>
                </div>
                <button
                  className="left-drawer-logout-mini"
                  onClick={handleLogout}
                  title="Đăng xuất"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <div className="left-drawer-auth-btns">
                <button
                  className="left-drawer-auth-btn primary"
                  onClick={() => { setIsLeftSidebarOpen(false); openAuthModal("customer", "login"); }}
                >
                  <User size={15} />
                  <span>Khách hàng</span>
                </button>
                <button
                  className="left-drawer-auth-btn secondary"
                  onClick={() => { setIsLeftSidebarOpen(false); openAuthModal("admin", "login"); }}
                >
                  <ShieldCheck size={15} />
                  <span>Quản trị viên</span>
                </button>
              </div>
            )}
          </div>

          <div className="left-drawer-section-label">Tiện Ích AI Độc Bản</div>

          <button
            className="left-drawer-item"
            onClick={() => { setIsLeftSidebarOpen(false); setIsToolsOpen(true); setActiveToolTab("scanner"); }}
          >
            <span className="left-drawer-item-icon"><Camera size={18} /></span>
            <div className="left-drawer-item-text">
              <div className="left-drawer-item-name">
                AI Nhận Diện Hoa <span className="left-drawer-pill">Hot</span>
              </div>
              <div className="left-drawer-item-desc">Tải ảnh hoa để AI phân tích tên & ý nghĩa</div>
            </div>
            <ChevronRight size={15} className="left-drawer-arrow" />
          </button>

          <button
            className="left-drawer-item"
            onClick={() => { setIsLeftSidebarOpen(false); setIsToolsOpen(true); setActiveToolTab("cardWriter"); }}
          >
            <span className="left-drawer-item-icon"><Feather size={18} /></span>
            <div className="left-drawer-item-text">
              <div className="left-drawer-item-name">AI Soạn Thiệp Cảm Xúc</div>
              <div className="left-drawer-item-desc">Chắp bút lời chúc tinh tế theo từng dịp</div>
            </div>
            <ChevronRight size={15} className="left-drawer-arrow" />
          </button>

          <button
            className="left-drawer-item"
            onClick={() => { setIsLeftSidebarOpen(false); setIsToolsOpen(true); setActiveToolTab("zodiac"); }}
          >
            <span className="left-drawer-item-icon"><Compass size={18} /></span>
            <div className="left-drawer-item-text">
              <div className="left-drawer-item-name">Hoa 12 Cung Hoàng Đạo</div>
              <div className="left-drawer-item-desc">Khám phá loài hoa bản mệnh & may mắn</div>
            </div>
            <ChevronRight size={15} className="left-drawer-arrow" />
          </button>

          <button
            className="left-drawer-item"
            onClick={() => { setIsLeftSidebarOpen(false); setIsToolsOpen(true); setActiveToolTab("orderTracker"); }}
          >
            <span className="left-drawer-item-icon"><Search size={18} /></span>
            <div className="left-drawer-item-text">
              <div className="left-drawer-item-name">Tra Cứu Đơn Hàng</div>
              <div className="left-drawer-item-desc">Theo dõi hành trình cắm hoa & giao hàng</div>
            </div>
            <ChevronRight size={15} className="left-drawer-arrow" />
          </button>

          <button
            className="left-drawer-item"
            onClick={() => { setIsLeftSidebarOpen(false); setIsChatOpen(true); }}
          >
            <span className="left-drawer-item-icon"><MessageCircle size={18} /></span>
            <div className="left-drawer-item-text">
              <div className="left-drawer-item-name">Trò Chuyện Florist AI</div>
              <div className="left-drawer-item-desc">Tư vấn chọn bó hoa phù hợp 24/7</div>
            </div>
            <ChevronRight size={15} className="left-drawer-arrow" />
          </button>

          <div className="left-drawer-divider" />
          <div className="left-drawer-section-label">Trải Nghiệm & Tài Khoản</div>

          <button
            className={`left-drawer-item ${isMusicPlaying ? 'is-active' : ''}`}
            onClick={toggleMusic}
          >
            <span className="left-drawer-item-icon">
              {isMusicPlaying ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </span>
            <div className="left-drawer-item-text">
              <div className="left-drawer-item-name">Nhạc nền: Chăm Hoa</div>
              <div className="left-drawer-item-desc">
                {isMusicPlaying ? "Đang phát — bấm để tạm dừng" : "Tạm dừng — bấm để phát nhạc"}
              </div>
            </div>
          </button>

          {authUser?.role === "customer" && (
            <button
              className={`left-drawer-item ${viewMode === "myOrders" ? 'is-active' : ''}`}
              onClick={() => {
                setViewMode(viewMode === "myOrders" ? "shop" : "myOrders");
                setIsLeftSidebarOpen(false);
              }}
            >
              <span className="left-drawer-item-icon">
                {viewMode === "myOrders" ? <Store size={18} /> : <Package size={18} />}
              </span>
              <div className="left-drawer-item-text">
                <div className="left-drawer-item-name">
                  {viewMode === "myOrders" ? "Quay Lại Cửa Hàng" : "Đơn Hàng Của Tôi"}
                </div>
                <div className="left-drawer-item-desc">Xem lịch sử đặt hoa & trạng thái giao</div>
              </div>
              <ChevronRight size={15} className="left-drawer-arrow" />
            </button>
          )}

          {authUser?.role === "admin" && (
            <button
              className={`left-drawer-item ${viewMode === "admin" ? 'is-active' : ''}`}
              onClick={() => {
                setViewMode(viewMode === "admin" ? "shop" : "admin");
                setIsLeftSidebarOpen(false);
              }}
            >
              <span className="left-drawer-item-icon">
                {viewMode === "admin" ? <Store size={18} /> : <ShieldCheck size={18} />}
              </span>
              <div className="left-drawer-item-text">
                <div className="left-drawer-item-name">
                  {viewMode === "admin" ? "Quay Lại Cửa Hàng" : "Quản Trị Đơn Hàng"}
                </div>
                <div className="left-drawer-item-desc">Quản lý toàn bộ đơn đặt hoa & trạng thái</div>
              </div>
              <ChevronRight size={15} className="left-drawer-arrow" />
            </button>
          )}
        </div>

        <div className="left-drawer-footer">
          Smart Flower Studio • 100% Hoa Tươi Đà Lạt
        </div>
      </aside>

      {/* 3. SHOP VIEW */}
      {viewMode === "shop" ? (
        <main className="container">
          {/* HERO EDITORIAL FLORAL BOUTIQUE (GIỮ NGUYÊN KHUNG HOA LEO TINH XẢO, NỘI DUNG SANG TRỌNG, TRƯỞNG THÀNH) */}
          <div className="hero-aristocrat-container">
            {/* Dây hoa leo nghệ thuật ôm góc và viền khung hộp (Giữ nguyên theo yêu cầu) */}
            <img src="/corner-rose-vine.png" alt="" className="hero-corner-vine-tl" />
            <img src="/corner-rose-vine.png" alt="" className="hero-corner-vine-tr" />
            <img src="/climbing-floral-stem.png" alt="" className="hero-climbing-stem-left" />
            <img src="/climbing-floral-stem.png" alt="" className="hero-climbing-stem-right" />

            <div className="hero-editorial-inner">
              <div className="hero-editorial-eyebrow">
                <span>SMART FLOWER</span>
                <span className="eyebrow-dot">•</span>
                <span>BOTANICAL & AI STUDIO</span>
              </div>

              <h1 className="hero-editorial-title">Smart Flower</h1>

              <div className="hero-editorial-ornament">
                <span className="ornament-line" />
                <span className="ornament-star">✦</span>
                <span className="ornament-line" />
              </div>

              <p className="hero-editorial-subtitle">
                Trao gửi yêu thương qua ngôn ngữ tinh khôi của loài hoa
              </p>

              <p className="hero-editorial-desc">
                Tuyển chọn hoa tươi Đà Lạt mỗi sáng theo phong cách boutique đương đại, kết hợp trợ lý
                Trí Tuệ Nhân Tạo giúp bạn nhận diện loài hoa, thấu hiểu ý nghĩa và chắp bút lời chúc tinh tế.
              </p>

              <div className="hero-editorial-actions">
                <button className="hero-btn-primary" onClick={() => setIsChatOpen(true)}>
                  <MessageCircle size={17} />
                  <span>Trò chuyện Florist AI</span>
                </button>
                <button
                  className="hero-btn-outline"
                  onClick={() => setIsLeftSidebarOpen(true)}
                >
                  <Menu size={17} />
                  <span>Mở Thanh Tiện Ích AI</span>
                </button>
              </div>
            </div>

            {/* Dải cam kết thanh lịch mạ vàng */}
            <div className="hero-aristocrat-footer">
              <div className="royal-highlight-item">
                <Truck size={15} color="#b5863d" />
                <span>Giao hỏa tốc 60 phút</span>
              </div>
              <div className="royal-highlight-item">
                <CheckCircle2 size={15} color="#b5863d" />
                <span>100% Hoa tươi tuyển chọn</span>
              </div>
              <div className="royal-highlight-item">
                <Sparkles size={15} color="#b5863d" />
                <span>Tặng thiệp thiết kế AI</span>
              </div>
              <div className="royal-highlight-item">
                <Star size={15} color="#b5863d" fill="#b5863d" />
                <span>Đánh giá 4.9 / 5</span>
              </div>
            </div>
          </div>

          {/* 5. BỘ LỌC CÁNH HOA & LÁ BIẾC */}
          <div className="filter-section">
            <div className="categories-bar">
              {OCCASIONS.map(occ => (
                <button
                  key={occ.name}
                  className={`category-pill ${selectedOccasion === occ.name ? 'active' : 'inactive'}`}
                  onClick={() => setSelectedOccasion(occ.name)}
                >
                  <span>{occ.icon}</span>
                  <span>{occ.name}</span>
                </button>
              ))}
            </div>

            <div className="filter-row">
              <div className="search-input-box">
                <Search size={18} />
                <input 
                  type="text" 
                  placeholder="Tìm kiếm hoa theo tên, loài hoa (hồng, tulip, hướng dương, lan...), ý nghĩa..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <select 
                className="price-select" 
                value={selectedPriceRange} 
                onChange={(e) => setSelectedPriceRange(e.target.value)}
              >
                <option value="all">💎 Tất cả mức giá</option>
                <option value="under500">Dưới 500.000 đ</option>
                <option value="500to700">500.000 đ - 700.000 đ</option>
                <option value="above700">Trên 700.000 đ</option>
              </select>
            </div>
          </div>

          {/* 6. LƯỚI SẢN PHẨM HOA */}
          {filteredFlowers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '70px 0', background: 'white', borderRadius: '28px', border: '1.5px dashed var(--rose-200)', margin: '20px 0 60px' }}>
              <div style={{ fontSize: '48px', marginBottom: '14px' }}>🌸</div>
              <h3 style={{ fontSize: '18px', color: '#1e293b', marginBottom: '8px' }}>Chưa tìm thấy mẫu hoa phù hợp</h3>
              <p style={{ color: '#64748b', fontSize: '14px', marginBottom: '18px' }}>Bạn có thể thử tìm kiếm từ khóa khác hoặc bấm nút dưới để xem toàn bộ kho hoa tươi.</p>
              <button className="hero-btn-secondary" onClick={() => { setSearchTerm(''); setSelectedOccasion('Tất cả'); setSelectedPriceRange('all'); }}>
                Xem tất cả 50 mẫu hoa tươi
              </button>
            </div>
          ) : (
            <div className="products-grid">
              {filteredFlowers.map(f => (
                <div 
                  key={f.id} 
                  id={`flower-card-${f.id}`}
                  className={`product-card ${highlightedFlowerId === f.id ? 'highlighted-flower-card' : ''}`}
                  onClick={() => { setSelectedFlowerDetail(f); setDetailQty(1); }}
                  title="Bấm để xem thông tin chi tiết hoa trước khi mua"
                >
                  <div className="product-img-wrapper">
                    <img src={f.image_url} alt={f.name} className="product-img" />
                    <div className="product-fresh-tag">
                      <span>🌿</span> Đà Lạt Fresh
                    </div>
                    <div className="product-view-hint">
                      <span>👁️ Xem chi tiết hoa</span>
                    </div>
                  </div>
                  <div className="product-info">
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap' }}>
                      <span className="product-tag">{f.occasion}</span>
                      {f.color_tone && (
                        <span className="product-color-badge">🎨 {f.color_tone}</span>
                      )}
                    </div>
                    <h3 className="product-title">{f.name}</h3>
                    <p className="product-meaning">"{f.meaning}"</p>
                    <div className="product-footer">
                      <div className="product-price">{f.price.toLocaleString('vi-VN')} đ</div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button 
                          className="btn-quick-view"
                          onClick={(e) => { e.stopPropagation(); setSelectedFlowerDetail(f); setDetailQty(1); }}
                          title="Xem thông tin chi tiết hoa trước khi mua"
                        >
                          👁️ Chi tiết
                        </button>
                        <button 
                          className="add-cart-btn" 
                          onClick={(e) => { e.stopPropagation(); addToCart(f); }}
                          title="Thêm vào giỏ hàng"
                        >
                          <ShoppingBag size={14} />
                          <span>+ Thêm</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      ) : viewMode === "myOrders" ? (
        /* CUSTOMER MY ORDERS VIEW */
        <main className="container" style={{ padding: '40px 20px 80px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h1 style={{ fontSize: '30px', color: '#7c1f36', fontFamily: "'Playfair Display', serif" }}>
                Đơn Hàng Của Tôi
              </h1>
              <p style={{ color: '#64748b' }}>
                Xin chào <strong>{authUser?.full_name}</strong> — theo dõi toàn bộ đơn hoa bạn đã đặt tại Smart Flower
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="hero-btn-outline" onClick={() => setViewMode("shop")}>
                <Store size={16} />
                <span>Tiếp tục chọn hoa</span>
              </button>
              <button className="hero-btn-primary" onClick={fetchMyOrders}>
                <RefreshCw size={15} />
                <span>Làm mới</span>
              </button>
            </div>
          </div>

          {isLoadingMyOrders ? (
            <div style={{ textAlign: 'center', padding: '60px 0', background: 'white', borderRadius: '24px' }}>
              <p style={{ color: '#64748b' }}>Đang tải lịch sử đơn hàng của bạn...</p>
            </div>
          ) : myOrders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'white', borderRadius: '24px', border: '1px dashed #e2e8f0' }}>
              <Package size={46} color="#c99b53" style={{ margin: '0 auto 12px' }} />
              <p style={{ color: '#475569', fontSize: '16px', fontWeight: '600', marginBottom: '6px' }}>
                Bạn chưa có đơn đặt hoa nào
              </p>
              <p style={{ color: '#94a3b8', fontSize: '13.5px', marginBottom: '18px' }}>
                Hãy khám phá bộ sưu tập hoa tươi Đà Lạt và gửi tặng người thương ngay hôm nay.
              </p>
              <button className="hero-btn-primary" onClick={() => setViewMode("shop")}>
                Khám phá bộ sưu tập hoa
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {myOrders.map(order => (
                <div key={order.id} style={{ background: 'white', padding: '22px 24px', borderRadius: '20px', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', border: '1px solid rgba(201, 155, 83, 0.25)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <span style={{ fontSize: '17px', fontWeight: '800', color: '#8f233d', marginRight: '12px' }}>
                        {order.order_code}
                      </span>
                      <span style={{ fontSize: '13px', color: '#64748b' }}>
                        {order.created_at ? new Date(order.created_at).toLocaleString('vi-VN') : ''}
                      </span>
                    </div>
                    <span style={{
                      padding: '5px 14px',
                      borderRadius: '9999px',
                      fontSize: '12.5px',
                      fontWeight: '700',
                      background: order.status === 'Đã hoàn thành' ? '#dcfce7' : (order.status === 'Đang giao hoa' ? '#fef9c3' : '#fdf2f4'),
                      color: order.status === 'Đã hoàn thành' ? '#166534' : (order.status === 'Đang giao hoa' ? '#854d0e' : '#8f233d')
                    }}>
                      {order.status}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Người nhận & Địa chỉ:</div>
                      <div style={{ fontWeight: '700', color: '#1e293b' }}>{order.customer_name} • {order.customer_phone}</div>
                      <div style={{ fontSize: '13.5px', color: '#475569', marginTop: '2px' }}>{order.delivery_address}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Lời chúc in thiệp:</div>
                      <div style={{ fontSize: '13.5px', fontStyle: 'italic', color: '#8f233d' }}>
                        "{order.card_message || 'Không có lời chúc'}"
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Sản phẩm đã đặt:</div>
                      {order.items && order.items.map((it, i) => (
                        <div key={i} style={{ fontSize: '13.5px', color: '#334155' }}>
                          • {it.flower_name || it.name} × <strong>{it.quantity}</strong> ({it.price.toLocaleString('vi-VN')} đ)
                        </div>
                      ))}
                      <div style={{ marginTop: '6px', fontSize: '16px', fontWeight: '800', color: '#8f233d' }}>
                        Tổng tiền: {order.total_amount.toLocaleString('vi-VN')} đ
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      ) : (
        /* ADMIN VIEW (CHỈ QUẢN TRỊ VIÊN ĐÃ ĐĂNG NHẬP — ĐƠN HÀNG + CRUD SẢN PHẨM + BIỂU ĐỒ PI 3.1) */
        <main className="container" style={{ padding: '40px 20px 80px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '11.5px', fontWeight: '800', letterSpacing: '1.8px', color: '#b5863d', textTransform: 'uppercase', marginBottom: '4px' }}>
                Khu vực Quản trị viên • {authUser?.email}
              </div>
              <h1 style={{ fontSize: '30px', color: '#7c1f36', fontFamily: "'Playfair Display', serif" }}>
                Bảng Quản Trị Hệ Thống
              </h1>
              <p style={{ color: '#64748b' }}>Quản lý đơn hàng, danh mục sản phẩm hoa, tồn kho tự động và biểu đồ doanh thu</p>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="hero-btn-primary"
                style={{ background: 'linear-gradient(135deg, #065f46 0%, #059669 100%)' }}
                onClick={() => { setIsChatOpen(false); setIsAdminAiOpen(true); }}
              >
                <ShieldCheck size={16} />
                <span>Trợ Lý Quản Trị AI</span>
              </button>
              <button className="hero-btn-outline" onClick={() => setViewMode("shop")}>
                <Store size={16} />
                <span>Xem Cửa Hàng</span>
              </button>
              <button
                className="hero-btn-primary"
                onClick={() => {
                  fetchAdminOrders();
                  fetchAdminProducts();
                  fetchAdminStats(statsDays);
                }}
              >
                <RefreshCw size={15} />
                <span>Làm mới dữ liệu</span>
              </button>
            </div>
          </div>

          {/* 3 THẺ THỐNG KÊ TỔNG QUAN CHO QUẢN TRỊ VIÊN */}
          <div className="admin-stats-grid">
            <div className="admin-stat-card">
              <div className="admin-stat-label">Tổng số đơn hàng</div>
              <div className="admin-stat-value">{adminOrders.length}</div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-label">Tổng doanh thu (không tính đơn hủy)</div>
              <div className="admin-stat-value" style={{ color: '#8f233d' }}>
                {adminOrders.filter(o => o.status !== 'Đã hủy').reduce((s, o) => s + (o.total_amount || 0), 0).toLocaleString('vi-VN')} đ
              </div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-label">Đơn chờ xác nhận</div>
              <div className="admin-stat-value" style={{ color: '#b5863d' }}>
                {adminOrders.filter(o => o.status === 'Chờ xác nhận').length}
              </div>
            </div>
          </div>

          {/* THANH CHUYỂN 3 TAB QUẢN TRỊ */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '22px', flexWrap: 'wrap' }}>
            {[
              { id: 'orders', label: `📦 Quản Lý Đơn Hàng (${adminOrders.length})` },
              { id: 'products', label: `🌸 Quản Lý Sản Phẩm (${adminProducts.filter(p => p.is_active !== false).length}/${adminProducts.length})` },
              { id: 'charts', label: '📊 Biểu Đồ Doanh Thu & Top 5 Hoa' },
            ].map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setAdminTab(t.id)}
                style={{
                  padding: '10px 18px',
                  borderRadius: '9999px',
                  border: adminTab === t.id ? '1.5px solid #8f233d' : '1px solid #e2d8c8',
                  background: adminTab === t.id ? '#8f233d' : '#ffffff',
                  color: adminTab === t.id ? '#ffffff' : '#475569',
                  fontWeight: '700',
                  fontSize: '13.5px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: QUẢN LÝ ĐƠN HÀNG (CÓ TỰ ĐỘNG TRỪ / HOÀN TỒN KHO 1 LẦN) */}
          {adminTab === 'orders' && (
            adminOrders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 0', background: 'white', borderRadius: '24px', border: '1px dashed #e2e8f0' }}>
                <Clock size={48} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
                <p style={{ color: '#64748b', fontSize: '16px' }}>Chưa có đơn hàng nào được đặt</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {adminOrders.map(order => (
                  <div key={order.id} style={{ background: 'white', padding: '24px', borderRadius: '20px', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', paddingBottom: '14px', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#be123c', marginRight: '12px' }}>
                          {order.order_code}
                        </span>
                        <span style={{ fontSize: '13px', color: '#64748b' }}>
                          {new Date(order.created_at).toLocaleString('vi-VN')}
                        </span>
                        {order.stock_deducted && (
                          <span style={{ marginLeft: '10px', fontSize: '11.5px', background: '#ecfdf5', color: '#047857', padding: '3px 9px', borderRadius: '9999px', fontWeight: '700' }}>
                            ✓ Đã trừ tồn kho
                          </span>
                        )}
                      </div>
                      <div>
                        <span style={{ 
                          padding: '4px 14px', 
                          borderRadius: '9999px', 
                          fontSize: '13px', 
                          fontWeight: 'bold',
                          background: order.status === 'Đã hoàn thành' ? '#dcfce7' : (order.status === 'Đã hủy' ? '#fee2e2' : (order.status === 'Đang giao hoa' || order.status === 'Đã xác nhận' ? '#fef9c3' : '#f1f5f9')),
                          color: order.status === 'Đã hoàn thành' ? '#166534' : (order.status === 'Đã hủy' ? '#991b1b' : (order.status === 'Đang giao hoa' || order.status === 'Đã xác nhận' ? '#854d0e' : '#475569'))
                        }}>
                          {order.status}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                      <div>
                        <h4 style={{ fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>Khách hàng & Nhận hoa:</h4>
                        <p style={{ fontWeight: '700' }}>{order.customer_name} - {order.customer_phone}</p>
                        <p style={{ fontSize: '13.5px', color: '#475569' }}>📍 {order.delivery_address}</p>
                      </div>

                      <div>
                        <h4 style={{ fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>Lời chúc in thiệp:</h4>
                        <p style={{ fontSize: '13.5px', fontStyle: 'italic', background: '#fff1f5', padding: '8px 12px', borderRadius: '10px', color: '#be123c' }}>
                          "{order.card_message || 'Không có lời chúc'}"
                        </p>
                      </div>

                      <div>
                        <h4 style={{ fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>Chi tiết hoa đã đặt:</h4>
                        {order.items && order.items.map((it, i) => (
                          <p key={i} style={{ fontSize: '13.5px' }}>
                            • {it.flower_name} x <strong>{it.quantity}</strong> ({it.price.toLocaleString('vi-VN')} đ)
                          </p>
                        ))}
                        <p style={{ marginTop: '6px', fontSize: '16px', fontWeight: '800', color: '#be123c' }}>
                          Tổng cộng: {order.total_amount.toLocaleString('vi-VN')} đ
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', borderTop: '1px dashed #f1f5f9', paddingTop: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '13px', fontWeight: '700', color: '#64748b' }}>Cập nhật tiến độ:</span>
                      <button 
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', cursor: 'pointer', fontSize: '12px' }}
                        onClick={() => handleUpdateStatus(order.id, 'Chờ xác nhận')}
                      >
                        Chờ xác nhận
                      </button>
                      <button 
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                        onClick={() => handleUpdateStatus(order.id, 'Đã xác nhận')}
                      >
                        ✓ Xác nhận (trừ kho)
                      </button>
                      <button 
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #fef08a', background: '#fefce8', color: '#854d0e', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                        onClick={() => handleUpdateStatus(order.id, 'Đang giao hoa')}
                      >
                        🚚 Đang giao hoa
                      </button>
                      <button 
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#166534', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                        onClick={() => handleUpdateStatus(order.id, 'Đã hoàn thành')}
                      >
                        ✅ Đã hoàn thành
                      </button>
                      <button 
                        style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                        onClick={() => handleUpdateStatus(order.id, 'Đã hủy')}
                      >
                        ❌ Hủy đơn (hoàn kho)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {/* TAB 2: QUẢN LÝ SẢN PHẨM HOA (CRUD + XÓA MỀM — PI 3.1) */}
          {adminTab === 'products' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <form
                onSubmit={handleSaveProduct}
                style={{ background: 'white', padding: '22px', borderRadius: '20px', border: '1px solid #f1e6d8', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h3 style={{ fontSize: '18px', color: '#7c1f36' }}>
                    {editingProductId ? `Chỉnh sửa mẫu hoa #${editingProductId}` : '➕ Thêm mẫu hoa mới'}
                  </h3>
                  {editingProductId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      style={{ border: '1px solid #cbd5e1', background: '#f8fafc', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12.5px' }}
                    >
                      Hủy chỉnh sửa
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', marginBottom: '4px', color: '#475569' }}>Tên bó hoa *</label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Bó hoa Hồng Pastel Đặc Biệt"
                      value={productForm.name}
                      onChange={e => setProductForm(p => ({ ...p, name: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', marginBottom: '4px', color: '#475569' }}>Giá bán (VNĐ, &gt; 0) *</label>
                    <input
                      type="number"
                      min="1000"
                      step="1000"
                      required
                      placeholder="450000"
                      value={productForm.price}
                      onChange={e => setProductForm(p => ({ ...p, price: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', marginBottom: '4px', color: '#475569' }}>Tồn kho (≥ 0) *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={productForm.stock_quantity}
                      onChange={e => setProductForm(p => ({ ...p, stock_quantity: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', marginBottom: '4px', color: '#475569' }}>Dịp tặng</label>
                    <select
                      value={productForm.occasion}
                      onChange={e => setProductForm(p => ({ ...p, occasion: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13.5px' }}
                    >
                      <option value="Sinh nhật">Sinh nhật</option>
                      <option value="Khai trương">Khai trương</option>
                      <option value="Tình yêu">Tình yêu</option>
                      <option value="Tốt nghiệp">Tốt nghiệp</option>
                      <option value="Chia buồn">Chia buồn</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', marginBottom: '4px', color: '#475569' }}>Đường dẫn ảnh</label>
                    <input
                      type="text"
                      placeholder="/flowers/flower_01.jpg"
                      value={productForm.image_url}
                      onChange={e => setProductForm(p => ({ ...p, image_url: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13.5px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', marginBottom: '4px', color: '#475569' }}>Mô tả ngắn</label>
                    <input
                      type="text"
                      placeholder="Mô tả thành phần, phong cách gói..."
                      value={productForm.description}
                      onChange={e => setProductForm(p => ({ ...p, description: e.target.value }))}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '13.5px' }}
                    />
                  </div>
                </div>

                {productFormError && (
                  <div style={{ marginTop: '10px', color: '#b91c1c', background: '#fef2f2', padding: '8px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: '600' }}>
                    {productFormError}
                  </div>
                )}

                <div style={{ marginTop: '14px' }}>
                  <button type="submit" className="hero-btn-primary" disabled={isSavingProduct}>
                    <span>{isSavingProduct ? 'Đang lưu...' : (editingProductId ? '💾 Cập nhật sản phẩm' : '➕ Lưu sản phẩm mới')}</span>
                  </button>
                </div>
              </form>

              <div style={{ background: 'white', borderRadius: '20px', border: '1px solid #f1f5f9', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                  <thead>
                    <tr style={{ background: '#fcf6ed', textAlign: 'left', color: '#7c1f36' }}>
                      <th style={{ padding: '12px 14px' }}>Sản phẩm</th>
                      <th style={{ padding: '12px 14px' }}>Dịp</th>
                      <th style={{ padding: '12px 14px' }}>Giá bán</th>
                      <th style={{ padding: '12px 14px' }}>Tồn kho</th>
                      <th style={{ padding: '12px 14px' }}>Trạng thái</th>
                      <th style={{ padding: '12px 14px' }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminProducts.map(prod => (
                      <tr key={prod.id} style={{ borderTop: '1px solid #f1f5f9', opacity: prod.is_active === false ? 0.55 : 1 }}>
                        <td style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img src={prod.image_url} alt={prod.name} style={{ width: '42px', height: '42px', borderRadius: '8px', objectFit: 'cover' }} />
                          <div>
                            <div style={{ fontWeight: '700', color: '#1e293b' }}>{prod.name}</div>
                            <div style={{ fontSize: '11.5px', color: '#64748b' }}>ID #{prod.id}</div>
                          </div>
                        </td>
                        <td style={{ padding: '10px 14px' }}>{prod.occasion}</td>
                        <td style={{ padding: '10px 14px', fontWeight: '700', color: '#8f233d' }}>{Number(prod.price).toLocaleString('vi-VN')} đ</td>
                        <td style={{ padding: '10px 14px', fontWeight: '700', color: prod.stock_quantity > 0 ? '#047857' : '#b91c1c' }}>{prod.stock_quantity} bó</td>
                        <td style={{ padding: '10px 14px' }}>
                          <span style={{ padding: '3px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: '700', background: prod.is_active === false ? '#f1f5f9' : '#dcfce7', color: prod.is_active === false ? '#64748b' : '#166534' }}>
                            {prod.is_active === false ? 'Đã ẩn' : 'Đang bán'}
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProductId(prod.id);
                              setProductForm({
                                name: prod.name || '',
                                price: String(prod.price || ''),
                                stock_quantity: String(prod.stock_quantity ?? 0),
                                image_url: prod.image_url || '/flowers/flower_01.jpg',
                                occasion: prod.occasion || 'Sinh nhật',
                                color_tone: prod.color_tone || '',
                                description: prod.description || '',
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            style={{ marginRight: '6px', padding: '5px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
                          >
                            ✏️ Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleProductActive(prod)}
                            style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #fecaca', background: prod.is_active === false ? '#ecfdf5' : '#fef2f2', color: prod.is_active === false ? '#047857' : '#b91c1c', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
                          >
                            {prod.is_active === false ? '↺ Mở bán lại' : '🗑 Ẩn (Xóa mềm)'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: BIỂU ĐỒ DOANH THU 14/30 NGÀY, TỶ LỆ TRẠNG THÁI & TOP 5 HOA BÁN CHẠY (PI 3.1) */}
          {adminTab === 'charts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ background: 'white', padding: '24px', borderRadius: '20px', border: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h3 style={{ fontSize: '18px', color: '#7c1f36' }}>📈 Biểu Đồ Doanh Thu {statsDays} Ngày Gần Nhất</h3>
                    <p style={{ fontSize: '12.5px', color: '#64748b' }}>Số liệu tính trực tiếp từ bảng orders & order_items (không tính đơn đã hủy)</p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {[14, 30].map(d => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setStatsDays(d)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '9999px',
                          border: statsDays === d ? '1.5px solid #8f233d' : '1px solid #cbd5e1',
                          background: statsDays === d ? '#fff1f5' : '#ffffff',
                          color: statsDays === d ? '#8f233d' : '#475569',
                          fontWeight: '700',
                          fontSize: '12.5px',
                          cursor: 'pointer',
                        }}
                      >
                        {d} ngày
                      </button>
                    ))}
                  </div>
                </div>

                {adminStats?.daily_revenue ? (() => {
                  const maxRev = Math.max(...adminStats.daily_revenue.map(r => r.revenue), 1);
                  return (
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '210px', padding: '16px 8px 4px', borderBottom: '1.5px solid #e2e8f0', overflowX: 'auto' }}>
                      {adminStats.daily_revenue.map(item => {
                        const pct = item.revenue > 0 ? Math.max(8, Math.round((item.revenue / maxRev) * 100)) : 2;
                        return (
                          <div key={item.date} style={{ flex: 1, minWidth: '28px', display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }} title={`${item.date}: ${item.revenue.toLocaleString('vi-VN')} đ`}>
                            {item.revenue > 0 && (
                              <span style={{ fontSize: '10px', fontWeight: '700', color: '#8f233d', marginBottom: '4px' }}>
                                {(item.revenue / 1000).toFixed(0)}k
                              </span>
                            )}
                            <div style={{ width: '72%', maxWidth: '34px', height: `${pct}%`, background: item.revenue > 0 ? 'linear-gradient(180deg, #b83f5d 0%, #8f233d 100%)' : '#e2e8f0', borderRadius: '6px 6px 0 0', transition: 'height 0.3s ease' }} />
                            <span style={{ fontSize: '10.5px', color: '#64748b', marginTop: '6px' }}>{item.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })() : <p style={{ color: '#64748b' }}>Đang tải dữ liệu doanh thu...</p>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                {/* Tỷ lệ đơn theo trạng thái */}
                <div style={{ background: 'white', padding: '22px', borderRadius: '20px', border: '1px solid #f1f5f9' }}>
                  <h3 style={{ fontSize: '17px', color: '#7c1f36', marginBottom: '14px' }}>📊 Tỷ Lệ Đơn Hàng Theo Trạng Thái</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {(adminStats?.status_breakdown || []).map(row => {
                      const total = Math.max(adminStats?.total_orders || 0, 1);
                      const pct = Math.round((row.count / total) * 100);
                      return (
                        <div key={row.status}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                            <span style={{ fontWeight: '600', color: '#334155' }}>{row.status}</span>
                            <span style={{ fontWeight: '700', color: '#8f233d' }}>{row.count} đơn ({pct}%)</span>
                          </div>
                          <div style={{ height: '10px', background: '#f1f5f9', borderRadius: '9999px', overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: row.status === 'Đã hoàn thành' ? '#10b981' : (row.status === 'Đã hủy' ? '#ef4444' : '#b83f5d'), borderRadius: '9999px' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Top 5 hoa bán chạy */}
                <div style={{ background: 'white', padding: '22px', borderRadius: '20px', border: '1px solid #f1f5f9' }}>
                  <h3 style={{ fontSize: '17px', color: '#7c1f36', marginBottom: '14px' }}>🏆 Top 5 Mẫu Hoa Bán Chạy Nhất</h3>
                  {(adminStats?.top_flowers || []).length === 0 ? (
                    <p style={{ color: '#64748b', fontSize: '13.5px' }}>Chưa có dữ liệu bán hàng.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {adminStats.top_flowers.map((item, idx) => (
                        <div key={item.flower_name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#fcf6ed', borderRadius: '12px' }}>
                          <div>
                            <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#1e293b' }}>
                              #{idx + 1}. {item.flower_name}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748b' }}>Doanh thu: {Number(item.revenue).toLocaleString('vi-VN')} đ</div>
                          </div>
                          <span style={{ background: '#8f233d', color: 'white', padding: '4px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: '800' }}>
                            {item.quantity} bó
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* 7. NÚT NỔI CHAT AI GÓC DƯỚI BÊN PHẢI (TÁCH BIỆT THEO VAI TRÒ: ADMIN AI vs FLORIST AI KHÁCH HÀNG) */}
      {viewMode === "admin" && authUser?.role === "admin" ? (
        <AdminAICopilot
          isOpen={isAdminAiOpen}
          onOpen={() => { setIsChatOpen(false); setIsAdminAiOpen(true); }}
          onClose={() => setIsAdminAiOpen(false)}
          backendUrl={BACKEND_URL}
          authToken={authToken}
          adminOrders={adminOrders}
          adminProducts={adminProducts}
          adminStats={adminStats}
          onRefreshAll={() => {
            fetchAdminOrders();
            fetchAdminProducts();
            fetchAdminStats(statsDays);
            fetchStoreFlowers();
          }}
          onSwitchAdminTab={(tabId) => setAdminTab(tabId)}
        />
      ) : (
        !isChatOpen && (
          <button
            className="floating-ai-chat-fab"
            onClick={() => setIsChatOpen(true)}
            title="Trò chuyện cùng Florist AI"
            aria-label="Mở chat Florist AI"
          >
            <MessageCircle size={20} />
            <span>Florist AI</span>
          </button>
        )
      )}

      {/* 8. MODAL BẢNG TIỆN ÍCH THÔNG MINH (SMART FLORAL HUB) */}
      {isToolsOpen && (
        <div className="utility-modal-overlay" onClick={() => setIsToolsOpen(false)}>
          <div className="utility-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="utility-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px' }}>
                  🌿
                </div>
                <div>
                  <h3 style={{ fontSize: '20px', color: '#1e293b', fontWeight: '800' }}>Bảng Tiện Ích Thông Minh</h3>
                  <p style={{ fontSize: '13px', color: '#059669', fontWeight: '700' }}>Khám phá các tính năng AI độc đáo cùng Smart Flower</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-icon-close-btn"
                onClick={() => setIsToolsOpen(false)}
                aria-label="Đóng bảng tiện ích thông minh"
                title="Đóng (Esc)"
              >
                <X size={20} />
              </button>
            </div>

            {/* TAB NAVIGATION */}
            <div className="utility-tabs">
              <button 
                className={`utility-tab-btn ${activeToolTab === 'scanner' ? 'active' : ''}`}
                onClick={() => setActiveToolTab('scanner')}
              >
                📷 AI Nhận Diện Hoa
              </button>
              <button 
                className={`utility-tab-btn ${activeToolTab === 'cardWriter' ? 'active' : ''}`}
                onClick={() => setActiveToolTab('cardWriter')}
              >
                💌 Soạn Thiệp AI
              </button>
              <button 
                className={`utility-tab-btn ${activeToolTab === 'zodiac' ? 'active' : ''}`}
                onClick={() => setActiveToolTab('zodiac')}
              >
                🔮 Hoa Theo Cung Hoàng Đạo
              </button>
              <button 
                className={`utility-tab-btn ${activeToolTab === 'orderTracker' ? 'active' : ''}`}
                onClick={() => setActiveToolTab('orderTracker')}
              >
                🔍 Tra Cứu Đơn Hàng
              </button>
            </div>

            {/* TAB 1: NHẬN DIỆN HOA QUA ẢNH */}
            {activeToolTab === 'scanner' && (
              <div className="utility-content">
                <input 
                  type="file" 
                  ref={scannerInputRef} 
                  accept="image/*" 
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files && e.target.files[0];
                    if (f) {
                      setScanImageName(f.name || "");
                      setScanResult("");
                      const r = new FileReader();
                      r.onloadend = () => setScanImage(r.result);
                      r.readAsDataURL(f);
                    }
                  }} 
                />

                {!scanImage ? (
                  <div className="upload-dropzone" onClick={() => scannerInputRef.current && scannerInputRef.current.click()}>
                    <Camera size={46} color="#059669" style={{ margin: '0 auto 12px' }} />
                    <h4 style={{ fontSize: '16.5px', color: '#065f46', marginBottom: '6px', fontWeight: '800' }}>
                      Bấm vào đây để tải ảnh bông hoa cần nhận diện
                    </h4>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Hỗ trợ ảnh chụp từ điện thoại hoặc ảnh tải trên mạng (JPG, PNG)</p>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center', background: '#f8fafc', padding: '14px', borderRadius: '18px', marginBottom: '18px', border: '1px solid #e2e8f0' }}>
                      <img src={scanImage} alt="Flower" style={{ width: '84px', height: '84px', objectFit: 'cover', borderRadius: '14px' }} />
                      <div style={{ flex: 1 }}>
                        <h4 style={{ fontSize: '14.5px', fontWeight: '800', color: '#1e293b' }}>Ảnh hoa đã sẵn sàng!</h4>
                        <p style={{ fontSize: '12.5px', color: '#64748b' }}>AI sẽ phân tích tên loài hoa, ý nghĩa và tìm sản phẩm tại shop.</p>
                      </div>
                      <button 
                        style={{ background: '#fee2e2', border: 'none', color: '#ef4444', padding: '8px 14px', borderRadius: '10px', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}
                        onClick={() => { setScanImage(null); setScanImageName(""); setScanResult(""); if (scannerInputRef.current) scannerInputRef.current.value = ""; }}
                      >
                        Đổi ảnh khác
                      </button>
                    </div>

                    <button 
                      className="hero-btn-primary" 
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={handleScanFlower}
                      disabled={isScanning}
                    >
                      {isScanning ? <RefreshCw className="spin" size={18} /> : <Sparkles size={18} />}
                      <span>{isScanning ? "Đang phân tích hình ảnh hoa..." : "Bắt đầu nhận diện hoa bằng AI"}</span>
                    </button>

                    {scanResult && (() => {
                      const scanTagMatch = scanResult.match(/\[SUGGESTED_FLOWERS:\s*([\d,\s]+)\]/);
                      const cleanScanText = scanTagMatch ? scanResult.replace(scanTagMatch[0], "").trim() : scanResult;
                      const scanSuggestedIds = scanTagMatch
                        ? scanTagMatch[1].split(",").map(id => parseInt(id.trim(), 10)).filter(id => !isNaN(id))
                        : [];
                      const scanSuggestedFlowers = scanSuggestedIds
                        .map(id => flowers.find(f => f.id === id))
                        .filter(Boolean);

                      return (
                        <div style={{ marginTop: '20px', background: '#ecfdf5', border: '1.5px solid #a7f3d0', padding: '18px', borderRadius: '18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#065f46', fontWeight: '800', marginBottom: '8px' }}>
                            <CheckCircle2 size={18} color="#059669" /> Kết Quả Phân Tích Loài Hoa:
                          </div>
                          <div style={{ fontSize: '14px', color: '#1e293b', whiteSpace: 'pre-wrap', lineHeight: '1.65' }}>
                            {renderFormattedText(cleanScanText)}
                          </div>

                          {scanSuggestedFlowers.length > 0 && (
                            <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px dashed #a7f3d0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <div style={{ fontSize: '12px', fontWeight: '800', color: '#065f46', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Sparkles size={14} /> MẪU HOA TƯƠNG ĐỒNG TẠI SMART FLOWER:
                              </div>
                              {scanSuggestedFlowers.map(f => (
                                <div key={f.id} className="chat-flower-card" style={{ background: '#ffffff' }}>
                                  <img
                                    src={f.image_url}
                                    alt={f.name}
                                    className="chat-flower-img"
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => { setSelectedFlowerDetail(f); setDetailQty(1); setIsToolsOpen(false); }}
                                  />
                                  <div
                                    className="chat-flower-info"
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => { setSelectedFlowerDetail(f); setDetailQty(1); setIsToolsOpen(false); }}
                                  >
                                    <div className="chat-flower-name" title={f.name}>{f.name}</div>
                                    <div className="chat-flower-price">{f.price.toLocaleString('vi-VN')} đ</div>
                                  </div>
                                  <button
                                    className="chat-flower-btn"
                                    onClick={() => addToCart(f)}
                                  >
                                    <ShoppingBag size={12} />
                                    <span>+ Thêm</span>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: SOẠN THIỆP AI */}
            {activeToolTab === 'cardWriter' && (
              <div className="utility-content">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '6px', color: '#334155' }}>Dịp tặng:</label>
                    <select 
                      value={cardOccasion} 
                      onChange={(e) => setCardOccasion(e.target.value)}
                      style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: '1.5px solid #e2e8f0', outline: 'none' }}
                    >
                      <option value="Sinh nhật">🎂 Sinh nhật</option>
                      <option value="Tình yêu / Kỷ niệm">💖 Tình yêu / Kỷ niệm</option>
                      <option value="Khai trương hồng phát">🎉 Khai trương</option>
                      <option value="Tốt nghiệp rực rỡ">🎓 Tốt nghiệp</option>
                      <option value="Lời xin lỗi chân thành">🕊️ Xin lỗi / Làm lành</option>
                      <option value="Tri ân Cha Mẹ / Thầy Cô">🌸 Tri ân Cha Mẹ</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '6px', color: '#334155' }}>Người nhận:</label>
                    <input 
                      type="text" 
                      placeholder="Ví dụ: Em bé iu, Mẹ, Bạn thân..."
                      value={cardRecipient}
                      onChange={(e) => setCardRecipient(e.target.value)}
                      style={{ width: '100%', padding: '11px 14px', borderRadius: '12px', border: '1.5px solid #e2e8f0', outline: 'none' }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '18px' }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', marginBottom: '6px', color: '#334155' }}>Phong cách cảm xúc:</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {["Ngọt ngào, lãng mạn", "Hài hước, dễ thương", "Trang trọng, sâu sắc"].map(tone => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setCardTone(tone)}
                        style={{
                          padding: '7px 16px',
                          borderRadius: '9999px',
                          border: cardTone === tone ? '1.5px solid #be123c' : '1px solid #e2e8f0',
                          background: cardTone === tone ? '#fff1f5' : 'white',
                          color: cardTone === tone ? '#be123c' : '#64748b',
                          fontSize: '12.5px',
                          fontWeight: '700',
                          cursor: 'pointer'
                        }}
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  className="hero-btn-primary" 
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={handleGenerateCard}
                  disabled={isGeneratingCard}
                >
                  <Sparkles size={18} />
                  <span>{isGeneratingCard ? "AI đang chắp bút sáng tác..." : "✨ Soạn Lời Chúc Cảm Xúc Ngay"}</span>
                </button>

                {generatedCard && (
                  <div style={{ marginTop: '20px', background: '#fff1f5', border: '1.5px solid #fecdd3', padding: '18px', borderRadius: '18px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ fontSize: '13px', fontWeight: '800', color: '#be123c' }}>💌 Lời chúc gợi ý cho bạn:</span>
                      <button 
                        style={{ background: 'white', border: '1px solid #fecdd3', color: '#be123c', padding: '5px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 'bold' }}
                        onClick={() => {
                          navigator.clipboard.writeText(generatedCard);
                          alert("Đã sao chép lời chúc vào khay nhớ tạm!");
                        }}
                      >
                        <Copy size={13} /> Sao chép
                      </button>
                    </div>
                    <div style={{ fontSize: '14px', color: '#1e293b', whiteSpace: 'pre-wrap', lineHeight: '1.65' }}>
                      {renderFormattedText(generatedCard)}
                    </div>
                    <button 
                      style={{ marginTop: '14px', background: '#be123c', color: 'white', border: 'none', padding: '9px 18px', borderRadius: '10px', cursor: 'pointer', fontSize: '12.5px', fontWeight: 'bold' }}
                      onClick={() => {
                        setCardMessage(generatedCard);
                        alert("Đã áp dụng lời chúc này vào Đơn Đặt Hàng của bạn! 🌸");
                        setIsToolsOpen(false);
                        setIsCartOpen(true);
                      }}
                    >
                      💌 Dán lời chúc này vào Đơn Hàng
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: CUNG HOÀNG ĐẠO */}
            {activeToolTab === 'zodiac' && (
              <div className="utility-content">
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '14px' }}>
                  Chọn cung hoàng đạo của bạn hoặc người thương để xem loài hoa hộ mệnh và may mắn:
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '8px', marginBottom: '20px' }}>
                  {ZODIAC_DATA.map(z => (
                    <button
                      key={z.sign}
                      onClick={() => setSelectedZodiac(z)}
                      style={{
                        padding: '10px 8px',
                        borderRadius: '12px',
                        border: selectedZodiac.sign === z.sign ? '2px solid #059669' : '1px solid #e2e8f0',
                        background: selectedZodiac.sign === z.sign ? '#ecfdf5' : 'white',
                        color: selectedZodiac.sign === z.sign ? '#065f46' : '#334155',
                        textAlign: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontWeight: '700', fontSize: '13px' }}>{z.sign}</div>
                      <div style={{ fontSize: '11px', color: '#94a3b8' }}>{z.date}</div>
                    </button>
                  ))}
                </div>

                {selectedZodiac && (
                  <div style={{ background: 'linear-gradient(135deg, #ecfdf5 0%, #fff1f5 100%)', border: '1.5px solid #a7f3d0', padding: '20px', borderRadius: '20px' }}>
                    <h4 style={{ fontSize: '18px', color: '#065f46', marginBottom: '6px', fontWeight: '800' }}>
                      🌟 Cung {selectedZodiac.sign} ({selectedZodiac.date})
                    </h4>
                    <p style={{ fontSize: '14px', marginBottom: '8px' }}>
                      🌺 <strong>Hoa hộ mệnh may mắn:</strong> <span style={{ color: '#be123c', fontWeight: 'bold' }}>{selectedZodiac.flower}</span>
                    </p>
                    <p style={{ fontSize: '13px', color: '#475569', fontStyle: 'italic', marginBottom: '14px' }}>
                      "{selectedZodiac.meaning}"
                    </p>
                    {flowers.find(f => f.id === selectedZodiac.flowerId) && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'white', padding: '12px 16px', borderRadius: '16px', border: '1px solid #fecdd3' }}>
                        <img 
                          src={flowers.find(f => f.id === selectedZodiac.flowerId).image_url} 
                          alt="Flower" 
                          style={{ width: '52px', height: '52px', objectFit: 'cover', borderRadius: '10px' }} 
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '13.5px', fontWeight: '700' }}>{flowers.find(f => f.id === selectedZodiac.flowerId).name}</div>
                          <div style={{ fontSize: '12.5px', color: '#be123c', fontWeight: '800' }}>{flowers.find(f => f.id === selectedZodiac.flowerId).price.toLocaleString('vi-VN')} đ</div>
                        </div>
                        <button 
                          className="chat-flower-btn"
                          onClick={() => {
                            addToCart(flowers.find(f => f.id === selectedZodiac.flowerId));
                            alert("Đã thêm bó hoa hộ mệnh vào giỏ hàng! 🌸");
                          }}
                        >
                          + Thêm giỏ
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: TRA CỨU ĐƠN HÀNG TRỰC TIẾP */}
            {activeToolTab === 'orderTracker' && (
              <div className="utility-content">
                <div style={{ display: 'flex', gap: '10px', marginBottom: '18px' }}>
                  <input 
                    type="text" 
                    placeholder="Nhập mã đơn hàng (ví dụ: DH-2881)..."
                    value={trackerCode}
                    onChange={(e) => setTrackerCode(e.target.value)}
                    style={{ flex: 1, padding: '12px 18px', borderRadius: '9999px', border: '1.5px solid #e2e8f0', outline: 'none', fontSize: '14px' }}
                    onKeyDown={(e) => e.key === 'Enter' && handleTrackOrder()}
                  />
                  <button className="hero-btn-primary" onClick={handleTrackOrder} disabled={isTrackingOrder}>
                    <Search size={16} />
                    <span>Tra cứu</span>
                  </button>
                </div>

                {trackerResult && (
                  trackerResult.notFound ? (
                    <div style={{ textAlign: 'center', padding: '30px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '18px', color: '#991b1b' }}>
                      Không tìm thấy đơn hàng có mã <strong>{trackerResult.code}</strong>. Bạn vui lòng kiểm tra lại mã nhé!
                    </div>
                  ) : (
                    <div style={{ background: '#f0fdf4', border: '1.5px solid #bbf7d0', padding: '22px', borderRadius: '20px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#be123c' }}>{trackerResult.order_code}</span>
                        <span style={{ background: '#059669', color: 'white', padding: '4px 14px', borderRadius: '9999px', fontSize: '12.5px', fontWeight: 'bold' }}>
                          {trackerResult.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '14px', lineHeight: '1.8', color: '#1e293b' }}>
                        <div>👤 <strong>Người nhận:</strong> {trackerResult.customer_name} ({trackerResult.customer_phone})</div>
                        <div>📍 <strong>Địa chỉ giao:</strong> {trackerResult.delivery_address}</div>
                        <div>💌 <strong>Thiệp:</strong> "{trackerResult.card_message || 'Không có lời chúc'}"</div>
                        <div style={{ marginTop: '10px', fontWeight: '800', color: '#059669', fontSize: '16.5px' }}>
                          Tổng thanh toán: {trackerResult.total_amount.toLocaleString('vi-VN')} đ
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 9. CHATBOT WINDOW (CHỈ HIỆN FLORIST AI KHÁCH HÀNG KHI KHÔNG Ở TRANG QUẢN TRỊ) */}
      {isChatOpen && viewMode !== "admin" && (
        <div className="chat-window">
          <div className="chat-header">
            <div>
              <h3>Florist AI Assistant 🌸</h3>
              <div className="chat-status">
                <span className="status-dot"></span>
                <span>Trực tuyến tư vấn siêu tốc 24/7</span>
              </div>
            </div>
            <button
              type="button"
              className="chat-close-btn"
              onClick={() => setIsChatOpen(false)}
              aria-label="Đóng cửa sổ Florist AI"
              title="Đóng (Esc)"
            >
              <X size={18} />
            </button>
          </div>

          <div className="chat-messages">
            {messages.map((m, idx) => {
              if (m.sender === "user") {
                return (
                  <div key={idx} className="message user">
                    {m.image && (
                      <img 
                        src={m.image} 
                        alt="Ảnh hoa bạn gửi" 
                        style={{ maxWidth: '100%', maxHeight: '160px', borderRadius: '12px', marginBottom: '8px', display: 'block', objectFit: 'cover' }} 
                      />
                    )}
                    <div>{m.text}</div>
                  </div>
                );
              }

              // Xử lý bóc tách thẻ gợi ý hoa [SUGGESTED_FLOWERS: id1, id2]
              const tagMatch = m.text.match(/\[SUGGESTED_FLOWERS:\s*([\d,\s]+)\]/);
              const cleanText = tagMatch ? m.text.replace(tagMatch[0], "").trim() : m.text;
              const suggestedIds = tagMatch
                ? tagMatch[1].split(",").map(id => parseInt(id.trim())).filter(id => !isNaN(id))
                : [];
              const suggestedFlowers = suggestedIds
                .map(id => flowers.find(f => f.id === id))
                .filter(Boolean);

              return (
                <div key={idx} className="message bot">
                  <div>{renderFormattedText(cleanText)}</div>
                  
                  {suggestedFlowers.length > 0 && (
                    <div className="chat-suggestion-box">
                      <div style={{ fontSize: '11.5px', fontWeight: '800', color: '#be123c', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Sparkles size={14} /> GỢI Ý HOA DÀNH CHO BẠN:
                      </div>
                      {suggestedFlowers.map((f, fIdx) => (
                        <div key={f.id} className="chat-flower-card">
                          <span className="chat-flower-index">#{fIdx + 1}</span>
                          <img
                            src={f.image_url}
                            alt={f.name}
                            className="chat-flower-img"
                            style={{ cursor: 'pointer' }}
                            title="Bấm để đi tới mục hoa này"
                            onClick={() => navigateToFlower(f, true)}
                          />
                          <div
                            className="chat-flower-info"
                            style={{ cursor: 'pointer' }}
                            onClick={() => navigateToFlower(f, false)}
                            title="Bấm để xem vị trí bó hoa trên trang"
                          >
                            <div className="chat-flower-name" title={f.name}>{f.name}</div>
                            <div className="chat-flower-price">{f.price.toLocaleString('vi-VN')} đ</div>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <button
                              type="button"
                              className="chat-flower-btn"
                              onClick={() => startChatOrderForFlower(f)}
                              title="AI đặt hàng hộ & mở mục hoa này"
                            >
                              <Sparkles size={11} />
                              <span>Đặt hộ</span>
                            </button>
                            <button
                              type="button"
                              className="chat-flower-btn secondary"
                              onClick={() => addToCart(f)}
                              title="Thêm vào giỏ hàng"
                            >
                              <ShoppingBag size={11} />
                              <span>+ Giỏ</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Nút mở nhanh mục hoa & chọn nhanh số lượng khi AI đang đặt hộ */}
                  {m.focusFlower && (
                    <div className="quick-prompts" style={{ marginTop: '8px' }}>
                      <button
                        type="button"
                        className="prompt-chip"
                        onClick={() => navigateToFlower(m.focusFlower, true)}
                      >
                        👁️ Mở chi tiết {m.focusFlower.name}
                      </button>
                    </div>
                  )}

                  {m.quickQty && chatOrderDraft && chatOrderDraft.step === "ask_qty" && idx === messages.length - 1 && (
                    <div className="quick-prompts" style={{ marginTop: '8px' }}>
                      {[1, 2, 3].map((q) => (
                        <button
                          key={q}
                          type="button"
                          className="prompt-chip"
                          onClick={() => handleSendMessage(`${q} bó`)}
                        >
                          🌸 {q} bó
                        </button>
                      ))}
                      <button
                        type="button"
                        className="prompt-chip"
                        onClick={() => handleSendMessage("Hủy")}
                      >
                        ✕ Chọn mẫu khác
                      </button>
                    </div>
                  )}

                  {/* Thẻ Hóa đơn xác nhận đặt hàng thành công ngay trong chat */}
                  {m.orderReceipt && (
                    <div className="chat-order-receipt">
                      <div className="chat-receipt-head">
                        <span>✅ Đơn hàng {m.orderReceipt.order_code}</span>
                        <span>{m.orderReceipt.total_amount.toLocaleString('vi-VN')} đ</span>
                      </div>
                      <div className="chat-receipt-body">
                        <div>🌸 <strong>{m.orderReceipt.quantity} × {m.orderReceipt.flower_name}</strong></div>
                        <div>👤 {m.orderReceipt.customer_name} • {m.orderReceipt.customer_phone}</div>
                        <div>📍 {m.orderReceipt.delivery_address}</div>
                        {m.orderReceipt.card_message && <div>💌 "{m.orderReceipt.card_message}"</div>}
                        <div>
                          💳 {m.orderReceipt.payment_method === "vietqr" ? "Chuyển khoản VietQR (MBBank)" : "Thanh toán khi nhận hoa (COD)"}
                        </div>
                      </div>
                      {m.orderReceipt.payment_method === "vietqr" && (
                        <div style={{ textAlign: 'center', marginTop: '8px' }}>
                          <img
                            src={`https://img.vietqr.io/image/MB-0345678999-compact2.png?amount=${m.orderReceipt.total_amount}&addInfo=${m.orderReceipt.order_code}&accountName=TIEM%20HOA%20SMART%20FLOWER`}
                            alt="VietQR"
                            style={{ width: '160px', height: '160px', borderRadius: '10px', border: '1.5px solid #be123c' }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Nút gợi ý câu hỏi mẫu ở tin nhắn chào đầu tiên */}
                  {idx === 0 && (
                    <div className="quick-prompts">
                      <button className="prompt-chip" onClick={() => handleSendMessage("Tư vấn hoa sinh nhật bạn gái tầm 500k")}>
                        🎂 Sinh nhật bạn gái ~500k
                      </button>
                      <button className="prompt-chip" onClick={() => handleSendMessage("Gợi ý kệ hoa khai trương tài lộc")}>
                        🎉 Hoa khai trương
                      </button>
                      <button className="prompt-chip" onClick={() => handleSendMessage("Tư vấn hoa tốt nghiệp tặng bạn thân")}>
                        🎓 Hoa tốt nghiệp
                      </button>
                      <button className="prompt-chip" onClick={() => chatFileRef.current && chatFileRef.current.click()}>
                        📷 Nhận diện hoa bằng ảnh
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {/* PHIẾU ĐẶT HÀNG HỘ TƯƠNG TÁC NGAY TRONG KHUNG CHAT */}
            {chatOrderDraft && chatOrderDraft.step === "ask_info" && (
              <div className="chat-inline-order-card">
                <div className="chat-inline-order-title">
                  <span>🛍️ Phiếu Đặt Hoa Hộ — Florist AI</span>
                  <button
                    type="button"
                    onClick={() => handleSendMessage("Hủy")}
                    style={{ border: 'none', background: 'transparent', color: '#9f1239', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}
                  >
                    ✕ Hủy
                  </button>
                </div>
                <div className="chat-inline-order-summary">
                  <strong>{chatOrderDraft.quantity} × {chatOrderDraft.flower.name}</strong>
                  <span style={{ color: '#be123c', fontWeight: '800' }}>
                    {(chatOrderDraft.flower.price * chatOrderDraft.quantity).toLocaleString('vi-VN')} đ
                  </span>
                </div>
                <div className="chat-inline-order-fields">
                  <input
                    type="text"
                    placeholder="Họ tên người nhận *"
                    value={chatOrderDraft.customerName}
                    onChange={(e) => setChatOrderDraft((d) => ({ ...d, customerName: e.target.value }))}
                  />
                  <input
                    type="tel"
                    placeholder="Số điện thoại *"
                    value={chatOrderDraft.customerPhone}
                    onChange={(e) => setChatOrderDraft((d) => ({ ...d, customerPhone: e.target.value }))}
                  />
                  <input
                    type="text"
                    placeholder="Địa chỉ giao hoa *"
                    value={chatOrderDraft.deliveryAddress}
                    onChange={(e) => setChatOrderDraft((d) => ({ ...d, deliveryAddress: e.target.value }))}
                  />
                  <input
                    type="text"
                    placeholder="Lời chúc in thiệp (tùy chọn)"
                    value={chatOrderDraft.cardMessage}
                    onChange={(e) => setChatOrderDraft((d) => ({ ...d, cardMessage: e.target.value }))}
                  />
                  <div className="chat-inline-pay-row">
                    <label className={chatOrderDraft.paymentMethod === "vietqr" ? "active" : ""}>
                      <input
                        type="radio"
                        name="chatPayMethod"
                        checked={chatOrderDraft.paymentMethod === "vietqr"}
                        onChange={() => setChatOrderDraft((d) => ({ ...d, paymentMethod: "vietqr" }))}
                      />
                      <span>💳 VietQR</span>
                    </label>
                    <label className={chatOrderDraft.paymentMethod === "cod" ? "active" : ""}>
                      <input
                        type="radio"
                        name="chatPayMethod"
                        checked={chatOrderDraft.paymentMethod === "cod"}
                        onChange={() => setChatOrderDraft((d) => ({ ...d, paymentMethod: "cod" }))}
                      />
                      <span>💵 COD</span>
                    </label>
                  </div>
                </div>
                <button
                  type="button"
                  className="chat-inline-order-submit"
                  disabled={isPlacingChatOrder}
                  onClick={() => submitChatOrder(chatOrderDraft)}
                >
                  {isPlacingChatOrder ? "Đang tạo đơn hàng..." : "✅ Xác nhận đặt hàng ngay"}
                </button>
              </div>
            )}

            {isLoading && (
              <div className="message bot" style={{ fontStyle: 'italic', color: '#059669', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="spin">🌸</span> Florist AI đang trả lời siêu tốc...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* XEM TRƯỚC ẢNH GỬI TRONG CHAT */}
          {chatImage && (
            <div style={{ padding: '8px 16px', background: '#fff1f5', display: 'flex', alignItems: 'center', gap: '10px', borderTop: '1px solid #fecdd3' }}>
              <img src={chatImage} alt="Preview" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #fb7185' }} />
              <div style={{ flex: 1, fontSize: '12px', color: '#be123c', fontWeight: '600' }}>
                Đã đính kèm ảnh hoa để nhận diện 📷
              </div>
              <X size={16} color="#ef4444" style={{ cursor: 'pointer' }} onClick={() => { setChatImage(null); if (chatFileRef.current) chatFileRef.current.value = ""; }} />
            </div>
          )}

          <div className="chat-input-area">
            <input 
              type="file" 
              ref={chatFileRef} 
              accept="image/*" 
              style={{ display: 'none' }} 
              onChange={(e) => {
                const f = e.target.files && e.target.files[0];
                if (f) {
                  setChatImageName(f.name || "");
                  const r = new FileReader();
                  r.onloadend = () => setChatImage(r.result);
                  r.readAsDataURL(f);
                }
              }} 
            />
            <button 
              type="button" 
              className="chat-cam-btn" 
              title="Tải ảnh hoa để AI nhận diện"
              onClick={() => chatFileRef.current && chatFileRef.current.click()}
            >
              <Camera size={18} />
            </button>
            <input 
              type="text" 
              className="chat-input"
              placeholder="Hỏi AI chọn hoa hoặc tải ảnh hoa..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            />
            <button className="chat-send-btn" onClick={() => handleSendMessage()} disabled={isLoading || (!inputMessage.trim() && !chatImage)}>
              <Send size={18} />
            </button>
          </div>
        </div>
      )}

      {/* 10. CART & CHECKOUT DRAWER */}
      {isCartOpen && (
        <div className="modal-overlay" onClick={() => setIsCartOpen(false)}>
          <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '22px', fontWeight: '800' }}>
                {orderSuccess ? "Đặt Hàng Thành Công!" : (isCheckoutStep ? "Thông Tin Giao Hoa" : "Giỏ Hàng Của Bạn")}
              </h2>
              <button
                type="button"
                className="modal-icon-close-btn"
                onClick={() => setIsCartOpen(false)}
                aria-label="Đóng giỏ hàng"
                title="Đóng (Esc)"
              >
                <X size={20} />
              </button>
            </div>

            {/* MÀN HÌNH ĐẶT HÀNG THÀNH CÔNG VỚI MÃ VIETQR */}
            {orderSuccess ? (
              <div style={{ flex: 1, overflowY: 'auto', textAlign: 'center', padding: '10px 4px' }}>
                <CheckCircle2 size={54} color="#10b981" style={{ margin: '0 auto 12px' }} />
                <h3 style={{ color: '#065f46', fontSize: '18px', marginBottom: '4px', fontWeight: '800' }}>Cảm ơn bạn đã đặt hoa!</h3>
                <p style={{ color: '#64748b', fontSize: '13px', marginBottom: '16px' }}>
                  Mã đơn hàng: <strong style={{ color: '#be123c' }}>{orderSuccess.order_code}</strong>
                </p>

                {orderSuccess.method === "vietqr" ? (
                  <div style={{ background: '#fff1f5', padding: '18px', borderRadius: '18px', border: '1.5px solid #fecdd3', marginBottom: '20px' }}>
                    <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#9f1239', marginBottom: '12px' }}>
                      Quét mã VietQR tự động qua bất kỳ App Ngân Hàng nào:
                    </p>
                    <img 
                      src={`https://img.vietqr.io/image/MB-0345678999-compact2.png?amount=${orderSuccess.total_amount}&addInfo=${orderSuccess.order_code}&accountName=TIEM%20HOA%20SMART%20FLOWER`} 
                      alt="VietQR Payment"
                      style={{ width: '220px', height: '220px', borderRadius: '14px', margin: '0 auto', display: 'block', border: '2px solid #be123c' }}
                    />
                    <div style={{ fontSize: '13px', color: '#475569', marginTop: '14px', textAlign: 'left', background: 'white', padding: '12px 16px', borderRadius: '12px', border: '1px solid #fecdd3' }}>
                      <div>Ngân hàng: <strong>MBBank Quân Đội</strong></div>
                      <div>Số tài khoản: <strong>0345678999</strong></div>
                      <div>Nội dung CK: <strong style={{ color: '#be123c' }}>{orderSuccess.order_code}</strong></div>
                      <div>Số tiền: <strong style={{ color: '#be123c' }}>{orderSuccess.total_amount.toLocaleString('vi-VN')} đ</strong></div>
                    </div>
                  </div>
                ) : (
                  <div style={{ background: '#f0fdf4', padding: '22px', borderRadius: '18px', border: '1.5px solid #bbf7d0', marginBottom: '20px' }}>
                    <Banknote size={40} color="#166534" style={{ margin: '0 auto 8px' }} />
                    <p style={{ fontSize: '14px', fontWeight: 'bold', color: '#166534' }}>Phương thức: Thanh toán khi nhận hoa (COD)</p>
                    <p style={{ fontSize: '12.5px', color: '#475569', marginTop: '6px' }}>Florist sẽ liên hệ số điện thoại của bạn để xác nhận trước khi giao.</p>
                  </div>
                )}

                <button 
                  className="hero-btn-primary" 
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => {
                    setIsCartOpen(false);
                    setOrderSuccess(null);
                    setIsCheckoutStep(false);
                  }}
                >
                  Hoàn tất & Quay lại cửa hàng
                </button>
              </div>
            ) : isCheckoutStep ? (
              /* FORM ĐIỀN THÔNG TIN ĐẶT HOA */
              <form onSubmit={handlePlaceOrder} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '14px', overflowY: 'auto', paddingRight: '4px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px', color: '#334155' }}>Họ và tên người đặt *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Ví dụ: Nguyễn Văn A"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px', color: '#334155' }}>Số điện thoại nhận hoa *</label>
                  <input 
                    type="tel" 
                    required 
                    placeholder="Ví dụ: 0987654321"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px', color: '#334155' }}>Địa chỉ giao hoa chi tiết *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px', color: '#334155' }}>Lời chúc in trên thiệp (Nếu có)</label>
                  <textarea 
                    rows={3}
                    placeholder="Chúc em sinh nhật vui vẻ, luôn xinh đẹp và rạng rỡ như đóa hoa này..."
                    value={cardMessage}
                    onChange={(e) => setCardMessage(e.target.value)}
                    style={{ width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', resize: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '8px', color: '#334155' }}>Phương thức thanh toán</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '11px 14px', border: paymentMethod === 'vietqr' ? '2px solid #be123c' : '1px solid #e2e8f0', borderRadius: '12px', background: paymentMethod === 'vietqr' ? '#fff1f5' : 'white', cursor: 'pointer' }}>
                      <input type="radio" name="payment" value="vietqr" checked={paymentMethod === 'vietqr'} onChange={() => setPaymentMethod('vietqr')} />
                      <QrCode size={18} color="#be123c" />
                      <span style={{ fontSize: '13.5px', fontWeight: '700' }}>Chuyển khoản VietQR tự động (Khuyên dùng)</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '11px 14px', border: paymentMethod === 'cod' ? '2px solid #be123c' : '1px solid #e2e8f0', borderRadius: '12px', background: paymentMethod === 'cod' ? '#fff1f5' : 'white', cursor: 'pointer' }}>
                      <input type="radio" name="payment" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                      <Banknote size={18} color="#059669" />
                      <span style={{ fontSize: '13.5px', fontWeight: '700' }}>Thanh toán tiền mặt khi nhận hoa (COD)</span>
                    </label>
                  </div>
                </div>

                <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px dashed #e2e8f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '17px', fontWeight: 'bold', marginBottom: '14px' }}>
                    <span>Tổng thanh toán:</span>
                    <span style={{ color: '#be123c' }}>{totalCartPrice.toLocaleString('vi-VN')} đ</span>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="button" style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', background: 'white', cursor: 'pointer', fontWeight: 'bold' }} onClick={() => setIsCheckoutStep(false)}>
                      Quay lại
                    </button>
                    <button type="submit" className="hero-btn-primary" style={{ flex: 2, justifyContent: 'center' }} disabled={isSubmittingOrder}>
                      {isSubmittingOrder ? "Đang xử lý..." : "Xác nhận đặt hoa"}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              /* DANH SÁCH MÓN HOA TRONG GIỎ */
              <>
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {cart.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
                      <ShoppingBag size={48} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
                      <p>Giỏ hàng của bạn đang trống</p>
                    </div>
                  ) : (
                    cart.map(item => (
                      <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '14px', borderBottom: '1px solid #f1f5f9', paddingBottom: '14px' }}>
                        <img src={item.image_url} alt={item.name} style={{ width: '64px', height: '64px', borderRadius: '12px', objectFit: 'cover' }} />
                        <div style={{ flex: 1 }}>
                          <h4 style={{ fontSize: '14.5px', fontWeight: '700' }}>{item.name}</h4>
                          <p style={{ color: '#be123c', fontWeight: '700', fontSize: '14px' }}>
                            {item.price.toLocaleString('vi-VN')} đ x {item.qty}
                          </p>
                        </div>
                        <Trash2 size={18} color="#ef4444" style={{ cursor: 'pointer' }} onClick={() => removeFromCart(item.id)} />
                      </div>
                    ))
                  )}
                </div>

                {cart.length > 0 && (
                  <div style={{ borderTop: '2px dashed #f1f5f9', paddingTop: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: '800', marginBottom: '16px' }}>
                      <span>Tổng tiền:</span>
                      <span style={{ color: '#be123c' }}>{totalCartPrice.toLocaleString('vi-VN')} đ</span>
                    </div>
                    <button className="hero-btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setIsCheckoutStep(true)}>
                      <span>Tiến hành đặt hàng</span>
                      <ArrowRight size={18} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* 10. MODAL XEM CHI TIẾT HOA TRƯỚC KHI MUA (THEO YÊU CẦU NGƯỜI DÙNG) */}
      {selectedFlowerDetail && (
        <div className="flower-modal-overlay" onClick={() => setSelectedFlowerDetail(null)}>
          <div className="flower-modal-container" onClick={(e) => e.stopPropagation()}>
            <button 
              className="flower-modal-close" 
              onClick={() => setSelectedFlowerDetail(null)}
              title="Đóng cửa sổ"
            >
              ✕
            </button>
            <div className="flower-modal-grid">
              {/* CỘT TRÁI: ẢNH HOA TO & THẺ CHẤT LƯỢNG */}
              <div className="modal-img-col">
                <div className="modal-img-wrapper">
                  <img 
                    src={selectedFlowerDetail.image_url} 
                    alt={selectedFlowerDetail.name} 
                    className="modal-flower-img" 
                  />
                  <div className="modal-tag-fresh">
                    <span>🌿</span> 100% Hoa tươi Đà Lạt
                  </div>
                </div>
                <div className="modal-meta-row">
                  <span>Mã hoa: #FL-{selectedFlowerDetail.id}</span>
                  <span style={{ color: '#059669', fontWeight: '700' }}>
                    ● Còn {selectedFlowerDetail.stock_quantity || 12} bó hôm nay
                  </span>
                </div>
              </div>

              {/* CỘT PHẢI: THÔNG TIN TINH GỌN, HIỆN ĐẠI (CHỈ HIỆN THÔNG TIN CẦN THIẾT) */}
              <div className="modal-info-col">
                <div className="modal-header-badge">
                  <span>🌸 {selectedFlowerDetail.occasion}</span>
                  <span>•</span>
                  <span>🎨 {selectedFlowerDetail.color_tone || "Đa sắc tinh tế"}</span>
                </div>

                <h2 className="modal-flower-title">{selectedFlowerDetail.name}</h2>

                <div className="modal-price-box">
                  <div className="modal-price-val">
                    {selectedFlowerDetail.price.toLocaleString('vi-VN')} đ
                  </div>
                  <div className="modal-price-note">
                    ✓ Miễn phí thiệp thiết kế & túi xách sang trọng
                  </div>
                </div>

                {/* 1. SỐ LƯỢNG KHO CÒN BAO NHIÊU */}
                <div className="modal-stock-badge">
                  <span className="stock-dot"></span>
                  <span>Tình trạng kho: <strong>Còn {selectedFlowerDetail.stock_quantity || 15} bó</strong> tươi tuyển chọn hôm nay</span>
                </div>

                {/* 2. KHÁCH MUỐN ĐẶT BAO NHIÊU (BỘ CHỌN SỐ LƯỢNG & TỔNG TIỀN TẠM TÍNH) */}
                <div className="modal-order-quantity-box">
                  <div className="order-qty-label-group">
                    <span className="order-qty-title">Số lượng bạn muốn đặt:</span>
                    <span className="order-qty-sub">Chọn số lượng bó muốn mua</span>
                  </div>
                  <div className="order-qty-controls-row">
                    <div className="order-qty-picker">
                      <button 
                        className="order-qty-btn" 
                        onClick={() => setDetailQty(Math.max(1, detailQty - 1))}
                        disabled={detailQty <= 1}
                        title="Giảm 1 bó"
                      >
                        −
                      </button>
                      <span className="order-qty-display">{detailQty}</span>
                      <button 
                        className="order-qty-btn" 
                        onClick={() => setDetailQty(Math.min(selectedFlowerDetail.stock_quantity || 20, detailQty + 1))}
                        disabled={detailQty >= (selectedFlowerDetail.stock_quantity || 20)}
                        title="Tăng 1 bó"
                      >
                        +
                      </button>
                    </div>
                    <div className="order-amount-preview">
                      <span className="amount-label">Tạm tính:</span>
                      <span className="amount-number">{(selectedFlowerDetail.price * detailQty).toLocaleString('vi-VN')} đ</span>
                    </div>
                  </div>
                </div>

                {/* 3. NÚT MUA HÀNG CHÍNH NỔI BẬT */}
                <div className="modal-primary-actions">
                  <button 
                    className="modal-btn-add-main"
                    onClick={() => {
                      for (let i = 0; i < detailQty; i++) {
                        addToCart(selectedFlowerDetail);
                      }
                      setSelectedFlowerDetail(null);
                    }}
                  >
                    <ShoppingBag size={18} />
                    <span>Thêm {detailQty > 1 ? `${detailQty} Bó` : ""} Vào Giỏ Hàng</span>
                  </button>

                  <button 
                    className="modal-btn-buy-instant"
                    onClick={() => {
                      for (let i = 0; i < detailQty; i++) {
                        addToCart(selectedFlowerDetail);
                      }
                      setSelectedFlowerDetail(null);
                      setIsCartOpen(true);
                      setIsCheckoutStep(true);
                    }}
                  >
                    <span>Mua Ngay</span>
                    <ArrowRight size={17} />
                  </button>
                </div>

                {/* 4. CÁC THÔNG TIN CÒN LẠI CHO VÀO BUTTON ĐỂ KHÁCH CẦN XEM THÌ BẤM XEM */}
                <div className="modal-expandable-section">
                  <div className="modal-section-title-sub">
                    <span>✨ Thông tin mở rộng (bấm để xem):</span>
                  </div>
                  <div className="modal-pill-buttons">
                    <button 
                      className={`modal-pill-btn ${activeDetailTab === 'meaning' ? 'active' : ''}`}
                      onClick={() => setActiveDetailTab(activeDetailTab === 'meaning' ? null : 'meaning')}
                    >
                      <span>💌</span>
                      <span>Ý Nghĩa Hoa</span>
                      <span className="pill-arrow">{activeDetailTab === 'meaning' ? '▲' : '▼'}</span>
                    </button>

                    <button 
                      className={`modal-pill-btn ${activeDetailTab === 'care' ? 'active' : ''}`}
                      onClick={() => setActiveDetailTab(activeDetailTab === 'care' ? null : 'care')}
                    >
                      <span>🌿</span>
                      <span>Cách Chăm Sóc</span>
                      <span className="pill-arrow">{activeDetailTab === 'care' ? '▲' : '▼'}</span>
                    </button>

                    <button 
                      className={`modal-pill-btn ${activeDetailTab === 'specs' ? 'active' : ''}`}
                      onClick={() => setActiveDetailTab(activeDetailTab === 'specs' ? null : 'specs')}
                    >
                      <span>📋</span>
                      <span>Hoa & Dịp Tặng</span>
                      <span className="pill-arrow">{activeDetailTab === 'specs' ? '▲' : '▼'}</span>
                    </button>
                  </div>

                  {/* NỘI DUNG XỔ RA KHI BẤM NÚT TƯƠNG ỨNG */}
                  {activeDetailTab === 'meaning' && (
                    <div className="modal-tab-content-panel animated-fade">
                      <div className="panel-title">💌 Ý Nghĩa & Thông Điệp Cảm Xúc:</div>
                      <p className="panel-text">"{selectedFlowerDetail.meaning}"</p>
                      {selectedFlowerDetail.description && (
                        <p className="panel-desc">{selectedFlowerDetail.description}</p>
                      )}
                    </div>
                  )}

                  {activeDetailTab === 'care' && (
                    <div className="modal-tab-content-panel animated-fade">
                      <div className="panel-title">🌿 Hướng Dẫn Chăm Sóc Hoa Tươi Bền Lâu:</div>
                      <div className="panel-care-grid">
                        {getFlowerCareTips(selectedFlowerDetail).map((tip, idx) => (
                          <div key={idx} className="panel-care-item">
                            <span style={{ fontSize: '16px' }}>{tip.icon}</span>
                            <div>
                              <strong>{tip.title}:</strong> <span>{tip.desc}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeDetailTab === 'specs' && (
                    <div className="modal-tab-content-panel animated-fade">
                      <div className="panel-title">📋 Chi Tiết Cấu Thành & Dịp Tặng:</div>
                      <div className="panel-specs-list">
                        <div>🌸 <strong>Loài hoa chính:</strong> {selectedFlowerDetail.main_flowers || 'Hoa tươi tuyển chọn'}</div>
                        <div>🎨 <strong>Tông màu:</strong> {selectedFlowerDetail.color_tone || 'Đa sắc rực rỡ'}</div>
                        <div>🎁 <strong>Dịp phù hợp:</strong> {selectedFlowerDetail.occasion || 'Mọi dịp đặc biệt'}</div>
                        <div>👥 <strong>Đối tượng tặng:</strong> {selectedFlowerDetail.target_audience || 'Người thương yêu'}</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 5. CÁC TIỆN ÍCH AI HỖ TRỢ CHO BÓ HOA NÀY */}
                <div className="modal-ai-assist-row">
                  <button 
                    className="modal-ai-pill"
                    onClick={() => {
                      const occ = selectedFlowerDetail.occasion || "Sinh nhật";
                      setCardOccasion(occ);
                      setIsToolsOpen(true);
                      setActiveToolTab("cardWriter");
                      setSelectedFlowerDetail(null);
                    }}
                  >
                    <span>💌</span>
                    <span>Soạn thiệp AI cho bó hoa này</span>
                  </button>

                  <button 
                    className="modal-ai-pill"
                    onClick={() => {
                      setIsChatOpen(true);
                      setInputMessage(`Hãy tư vấn chi tiết hơn về bó hoa "${selectedFlowerDetail.name}" (giá ${selectedFlowerDetail.price.toLocaleString('vi-VN')} đ, tone ${selectedFlowerDetail.color_tone}) cho mình nhé!`);
                      setSelectedFlowerDetail(null);
                    }}
                  >
                    <span>💬</span>
                    <span>Hỏi Florist AI về bó hoa</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 10b. MODAL ĐĂNG NHẬP / ĐĂNG KÝ PHÂN QUYỀN (KHÁCH HÀNG & QUẢN TRỊ VIÊN) */}
      {isAuthModalOpen && (
        <div className="auth-modal-overlay" onClick={() => setIsAuthModalOpen(false)}>
          <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              className="auth-modal-close"
              onClick={() => setIsAuthModalOpen(false)}
              aria-label="Đóng cửa sổ đăng nhập"
            >
              <X size={18} />
            </button>

            <div className="auth-modal-header">
              <div className="auth-modal-icon">
                {authRoleTab === "admin" ? (
                  <ShieldCheck size={24} color="#8f233d" />
                ) : (
                  <Flower2 size={24} color="#8f233d" />
                )}
              </div>
              <h2 className="auth-modal-title">
                {authRoleTab === "admin"
                  ? "Đăng Nhập Quản Trị Viên"
                  : authMode === "register"
                    ? "Đăng Ký Khách Hàng"
                    : "Đăng Nhập Khách Hàng"}
              </h2>
              <p className="auth-modal-subtitle">
                {authRoleTab === "admin"
                  ? "Dành riêng cho quản trị hệ thống Smart Flower quản lý đơn hàng & kho hoa"
                  : authMode === "register"
                    ? "Tạo tài khoản để lưu thông tin giao hoa và theo dõi lịch sử đặt hàng"
                    : "Đăng nhập để xem lịch sử đơn hoa và tự động điền thông tin nhận hàng"}
              </p>
            </div>

            {/* 2 TAB PHÂN CỔNG: KHÁCH HÀNG vs QUẢN TRỊ VIÊN */}
            <div className="auth-role-switcher">
              <button
                type="button"
                className={`auth-role-tab ${authRoleTab === "customer" ? "active" : ""}`}
                onClick={() => { setAuthRoleTab("customer"); setAuthError(""); }}
              >
                <User size={15} />
                <span>Khách Hàng</span>
              </button>
              <button
                type="button"
                className={`auth-role-tab ${authRoleTab === "admin" ? "active" : ""}`}
                onClick={() => { setAuthRoleTab("admin"); setAuthMode("login"); setAuthError(""); }}
              >
                <ShieldCheck size={15} />
                <span>Quản Trị Viên</span>
              </button>
            </div>

            <form className="auth-form" onSubmit={handleAuthSubmit}>
              {authRoleTab === "customer" && authMode === "register" && (
                <>
                  <div className="auth-field">
                    <label>Họ và tên *</label>
                    <div className="auth-input-wrap">
                      <User size={15} className="auth-input-icon" />
                      <input
                        type="text"
                        required
                        placeholder="Ví dụ: Nguyễn Như Quỳnh"
                        value={authFullName}
                        onChange={(e) => setAuthFullName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="auth-field-row">
                    <div className="auth-field">
                      <label>Số điện thoại</label>
                      <div className="auth-input-wrap">
                        <Phone size={15} className="auth-input-icon" />
                        <input
                          type="tel"
                          placeholder="0988 xxx xxx"
                          value={authPhone}
                          onChange={(e) => setAuthPhone(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="auth-field">
                      <label>Địa chỉ nhận hoa</label>
                      <div className="auth-input-wrap">
                        <MapPin size={15} className="auth-input-icon" />
                        <input
                          type="text"
                          placeholder="TP. Thái Nguyên"
                          value={authAddress}
                          onChange={(e) => setAuthAddress(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div className="auth-field">
                <label>Email đăng nhập *</label>
                <div className="auth-input-wrap">
                  <Mail size={15} className="auth-input-icon" />
                  <input
                    type="email"
                    required
                    placeholder={authRoleTab === "admin" ? "admin@smartflower.vn" : "khach@smartflower.vn"}
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="auth-field">
                <label>Mật khẩu *</label>
                <div className="auth-input-wrap">
                  <Lock size={15} className="auth-input-icon" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                  />
                </div>
              </div>

              {authError && <div className="auth-error-box">{authError}</div>}

              <button type="submit" className="auth-submit-btn" disabled={isAuthLoading}>
                {isAuthLoading
                  ? "Đang xử lý..."
                  : authRoleTab === "admin"
                    ? "Đăng Nhập Quản Trị"
                    : authMode === "register"
                      ? "Tạo Tài Khoản Khách Hàng"
                      : "Đăng Nhập"}
              </button>
            </form>

            {/* CHUYỂN ĐỔI ĐĂNG NHẬP / ĐĂNG KÝ CHO KHÁCH HÀNG */}
            {authRoleTab === "customer" && (
              <div className="auth-switch-mode">
                {authMode === "login" ? (
                  <>
                    Chưa có tài khoản?{" "}
                    <button type="button" onClick={() => { setAuthMode("register"); setAuthError(""); }}>
                      Đăng ký ngay
                    </button>
                  </>
                ) : (
                  <>
                    Đã có tài khoản?{" "}
                    <button type="button" onClick={() => { setAuthMode("login"); setAuthError(""); }}>
                      Đăng nhập
                    </button>
                  </>
                )}
              </div>
            )}

            {/* HỘP ĐIỀN NHANH TÀI KHOẢN MẪU (TIỆN DEMO & BẢO VỆ ĐỒ ÁN) */}
            <div className="auth-demo-box">
              <div className="auth-demo-title">Tài khoản trải nghiệm nhanh:</div>
              <div className="auth-demo-actions">
                <button type="button" className="auth-demo-pill" onClick={() => fillDemoAccount("customer")}>
                  <User size={13} />
                  <span>Khách mẫu (khach@smartflower.vn)</span>
                </button>
                <button type="button" className="auth-demo-pill admin" onClick={() => fillDemoAccount("admin")}>
                  <ShieldCheck size={13} />
                  <span>Admin mẫu (admin@smartflower.vn)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 11. LUXURY FOOTER (BOUTIQUE FLORAL & GRADUATION THESIS) */}
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            {/* CỘT 1: THƯƠNG HIỆU & ĐỒ ÁN */}
            <div className="footer-about">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <span style={{ fontSize: '26px' }}>🌸</span>
                <span style={{ fontSize: '22px', fontWeight: '800', color: 'white' }}>Smart Flower Studio</span>
              </div>
              <p>
                Tiệm hoa tươi công nghệ hàng đầu, kết hợp giữa nghệ thuật cắm hoa đương đại và 
                Trí Tuệ Nhân Tạo AI giúp cá nhân hóa từng món quà yêu thương của bạn.
              </p>
              <div className="thesis-box">
                <div style={{ fontWeight: '800', color: '#fb7185', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Award size={15} /> ĐỒ ÁN TỐT NGHIỆP CNTT
                </div>
                <div><strong>Sinh viên:</strong> Nguyễn Như Quỳnh - Lớp CN CNTT K22A</div>
                <div><strong>MSSV:</strong> DTC235200893</div>
                <div><strong>Đơn vị:</strong> Khoa CNTT, ĐH Công nghệ Thông tin & Truyền thông - ICTU</div>
              </div>
            </div>

            {/* CỘT 2: CAM KẾT */}
            <div className="footer-col">
              <h4>Cam Kết Dịch Vụ</h4>
              <ul className="footer-links">
                <li><Check size={14} color="#10b981" /> 100% Hoa tươi Đà Lạt tuyển chọn</li>
                <li><Check size={14} color="#10b981" /> Giao hoa hỏa tốc 60 phút</li>
                <li><Check size={14} color="#10b981" /> Bảo hành hoa tươi 3 ngày</li>
                <li><Check size={14} color="#10b981" /> Tặng kèm thiệp & AI viết lời chúc</li>
                <li><Check size={14} color="#10b981" /> Chụp ảnh hoa thực tế trước khi gửi</li>
              </ul>
            </div>

            {/* CỘT 3: CỬA HÀNG */}
            <div className="footer-col">
              <h4>Hệ Thống Tiệm Hoa</h4>
              <ul className="footer-links">
                <li><MapPin size={15} color="#fb7185" /> Cơ sở 1: Đường Z115, TP. Thái Nguyên</li>
                <li><MapPin size={15} color="#fb7185" /> Cơ sở 2: 86 Nguyễn Trãi, Thanh Xuân, HN</li>
                <li><Phone size={15} color="#fb7185" /> Hotline: 1900 6868 - 0988 123 456</li>
                <li><Clock size={15} color="#fb7185" /> Giờ mở cửa: 07:00 - 22:00 hàng ngày</li>
              </ul>
            </div>

            {/* CỘT 4: THANH TOÁN */}
            <div className="footer-col">
              <h4>Thanh Toán & Hỗ Trợ</h4>
              <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '12px' }}>
                Hỗ trợ thanh toán nhanh chóng, bảo mật qua mã VietQR tự động hoặc COD tiền mặt khi nhận hoa.
              </p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ background: 'rgba(255,255,255,0.08)', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
                  💳 VietQR 24/7
                </span>
                <span style={{ background: 'rgba(255,255,255,0.08)', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
                  💵 COD Tiền mặt
                </span>
                <span style={{ background: 'rgba(255,255,255,0.08)', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
                  🏦 MBBank
                </span>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <div>© 2026 Smart Flower AI Studio. All rights reserved. Đồ án tốt nghiệp ICTU.</div>
            <div style={{ display: 'flex', gap: '16px' }}>
              <span>Chính sách bảo mật</span>
              <span>Điều khoản dịch vụ</span>
              <span>Hướng dẫn chăm sóc hoa</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
