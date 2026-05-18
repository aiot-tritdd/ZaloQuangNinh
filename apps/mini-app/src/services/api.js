import { getAccessToken } from "zmp-sdk/apis";

const BASE_URL = import.meta.env?.VITE_API_URL || "http://localhost:3000";

const DEMO_ARTIFACTS = [
  {
    id: "a1",
    name: "Trống đồng Đông Sơn",
    era: "Thế kỷ 3-2 TCN",
    description:
      "Trống đồng nghi lễ tiêu biểu của văn hóa Đông Sơn, phát hiện tại vùng Quảng Ninh.",
    audioGuides: {},
  },
  {
    id: "a2",
    name: "Bình gốm men ngọc thời Trần",
    era: "Thế kỷ 13-14",
    description:
      "Bình gốm men ngọc thời Trần với hoa văn sen và rồng mây của gốm sứ Đại Việt.",
    audioGuides: {},
  },
  {
    id: "a3",
    name: "Bia đá Hán Nôm",
    era: "Thế kỷ 15",
    description:
      "Bia đá khắc chữ Hán Nôm ghi lại sự kiện lịch sử tại Quảng Ninh.",
    audioGuides: {},
  },
  {
    id: "a4",
    name: "Thuyền nan truyền thống Hạ Long",
    era: "Thế kỷ 19-20",
    description:
      "Thuyền nan của ngư dân vịnh Hạ Long, gắn với kỹ thuật thủ công vùng Đông Bắc.",
    audioGuides: {},
  },
  {
    id: "a5",
    name: "Trang phục lễ hội dân tộc Dao",
    era: "Thế kỷ 20",
    description:
      "Trang phục lễ hội thêu tay của phụ nữ dân tộc Dao Quảng Ninh.",
    audioGuides: {},
  },
];

const DEMO_TOURS = [
  {
    id: "t1",
    name: "Hành trình Đông Sơn - Hạ Long",
    artifactIds: ["a1", "a2", "a3"],
    durationMin: 45,
  },
  {
    id: "t2",
    name: "Di sản văn hóa phi vật thể",
    artifactIds: ["a4", "a5"],
    durationMin: 30,
  },
];

const DEMO_TICKET_TYPES = [
  { key: "adult", price: 50000, labelKey: "ticket.adult" },
  { key: "student", price: 25000, labelKey: "ticket.student" },
  { key: "child", price: 0, labelKey: "ticket.child" },
];

let cachedToken = null;

async function loginAsVisitor() {
  const storedToken = localStorage.getItem("btqn_access_token");
  if (storedToken) return storedToken;

  const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Tenant-Id": "btqn",
    },
    body: JSON.stringify({ username: "visitor", password: "visitor-pass" }),
  });

  if (!res.ok) throw new Error(`Auth error ${res.status}`);
  const session = await res.json();
  localStorage.setItem("btqn_access_token", session.accessToken);
  return session.accessToken;
}

async function getToken() {
  if (cachedToken) return cachedToken;
  try {
    cachedToken = await getAccessToken();
  } catch {
    cachedToken = await loginAsVisitor();
  }
  return cachedToken;
}

function demoResponse(path, options) {
  const method = options.method || "GET";

  if (method === "POST" && path.match(/^\/museum\/tours\/[^/]+\/complete$/)) {
    const tourId = path.split("/")[3];
    return { status: "completed", tourId };
  }
  if (method === "POST" && path === "/museum/itinerary") {
    const body = options.body ? JSON.parse(options.body) : {};
    const dur = body.durationMin || 60;
    const filtered = DEMO_ARTIFACTS.slice(0, dur >= 120 ? 5 : dur >= 60 ? 3 : 2);
    return { artifacts: filtered, durationMin: dur };
  }
  if (method === "POST" && path === "/museum/chat") {
    return { reply: "Xin lỗi, dịch vụ chatbot chưa kết nối. Vui lòng thử lại sau." };
  }
  if (method === "POST" && path === "/museum/tickets/order") {
    return {
      orderId: `demo_${Date.now()}`,
      appTransId: `demo_${Date.now()}`,
      zpToken: null,
      vnpayUrl: null,
      qrDataUrl: null,
      status: "pending",
    };
  }
  if (method === "GET" && path.match(/^\/museum\/tickets\/order\/[^/]+\/status$/)) {
    return { paid: false, status: "pending" };
  }

  if (path === "/museum/artifacts") return { data: DEMO_ARTIFACTS };
  if (path.startsWith("/museum/artifacts/")) {
    const id = path.split("/").at(-1);
    return DEMO_ARTIFACTS.find((a) => a.id === id) ?? null;
  }
  if (path === "/museum/tours") return { data: DEMO_TOURS };
  if (path.startsWith("/museum/tours/")) {
    const id = path.split("/").at(-1);
    return DEMO_TOURS.find((t) => t.id === id) ?? null;
  }
  if (path === "/museum/tickets") return { data: [] };
  if (path === "/museum/ticket-types") return DEMO_TICKET_TYPES;
  if (path === "/museum/ble/position") {
    return { floor: 1, position: null, nearbyArtifacts: [] };
  }

  return null;
}

async function apiFetch(path, options = {}) {
  try {
    const token = await getToken();
    const res = await fetch(`${BASE_URL}/api/v1${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "X-Tenant-Id": "btqn",
        ...options.headers,
      },
    });

    if (!res.ok) throw new Error(`API error ${res.status}: ${path}`);
    return res.json();
  } catch (error) {
    console.warn(`[api] Using local demo data for ${path}`, error);
    const fallback = demoResponse(path, options);
    if (fallback !== null) return fallback;
    throw error;
  }
}

export const museumApi = {
  // Artifacts
  getArtifacts: () => apiFetch("/museum/artifacts"),
  getArtifact: (id) => apiFetch(`/museum/artifacts/${id}`),

  // Tours
  getTours: () => apiFetch("/museum/tours"),
  getTour: (id) => apiFetch(`/museum/tours/${id}`),
  completeTour: (id) => apiFetch(`/museum/tours/${id}/complete`, { method: "POST" }),

  // Tickets
  getMyTickets: () => apiFetch("/museum/tickets"),
  getTicketTypes: () => apiFetch("/museum/ticket-types"),
  createTicketOrder: (payload) =>
    apiFetch("/museum/tickets/order", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // BLE indoor positioning
  getBlePosition: () => apiFetch("/museum/ble/position"),

  // Personalized itinerary
  generateItinerary: (payload) =>
    apiFetch("/museum/itinerary", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // AI Chatbot
  chatMessage: (payload) =>
    apiFetch("/museum/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // QR Banking — poll for payment confirmation
  getOrderStatus: (orderId) => apiFetch(`/museum/tickets/order/${orderId}/status`),
};
