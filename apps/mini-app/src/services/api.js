import { getAccessToken } from "zmp-sdk/apis";

const BASE_URL = import.meta.env?.VITE_API_URL || "http://localhost:3000";

const DEMO_ARTIFACTS = [
  {
    id: "a1",
    name: "Trong dong Dong Son",
    era: "The ky 3-2 TCN",
    description:
      "Trong dong nghi le tieu bieu cua van hoa Dong Son, phat hien tai vung Quang Ninh.",
  },
  {
    id: "a2",
    name: "Binh gom men ngoc thoi Tran",
    era: "The ky 13-14",
    description:
      "Binh gom men ngoc thoi Tran voi hoa van sen va rong may cua gom su Dai Viet.",
  },
  {
    id: "a3",
    name: "Bia da Han Nom",
    era: "The ky 15",
    description:
      "Bia da khac chu Han Nom ghi lai su kien lich su tai Quang Ninh.",
  },
  {
    id: "a4",
    name: "Thuyen nan truyen thong Ha Long",
    era: "The ky 19-20",
    description:
      "Thuyen nan cua ngu dan vinh Ha Long, gan voi ky thuat thu cong vung Dong Bac.",
  },
  {
    id: "a5",
    name: "Trang phuc le hoi dan toc Dao",
    era: "The ky 20",
    description:
      "Trang phuc le hoi theu tay cua phu nu dan toc Dao Quang Ninh.",
  },
];

const DEMO_TOURS = [
  {
    id: "t1",
    name: "Hanh trinh Dong Son - Ha Long",
    artifactIds: ["a1", "a2", "a3"],
    durationMin: 45,
  },
  {
    id: "t2",
    name: "Di san van hoa phi vat the",
    artifactIds: ["a4", "a5"],
    durationMin: 30,
  },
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
  if (options.method === "POST" && path.match(/^\/museum\/tours\/[^/]+\/complete$/)) {
    const tourId = path.split("/")[3];
    return { status: "completed", tourId };
  }

  if (path === "/museum/artifacts") return { data: DEMO_ARTIFACTS };
  if (path.startsWith("/museum/artifacts/")) {
    const id = path.split("/").at(-1);
    return DEMO_ARTIFACTS.find((artifact) => artifact.id === id) ?? null;
  }

  if (path === "/museum/tours") return { data: DEMO_TOURS };
  if (path.startsWith("/museum/tours/")) {
    const id = path.split("/").at(-1);
    return DEMO_TOURS.find((tour) => tour.id === id) ?? null;
  }

  if (path === "/museum/tickets") return { data: [] };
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
    console.warn(`Using local demo data for ${path}`, error);
    const fallback = demoResponse(path, options);
    if (fallback) return fallback;
    throw error;
  }
}

export const museumApi = {
  getArtifacts: () => apiFetch("/museum/artifacts"),
  getArtifact: (id) => apiFetch(`/museum/artifacts/${id}`),
  getTours: () => apiFetch("/museum/tours"),
  getTour: (id) => apiFetch(`/museum/tours/${id}`),
  completeTour: (id) => apiFetch(`/museum/tours/${id}/complete`, { method: "POST" }),
  getMyTickets: () => apiFetch("/museum/tickets"),
};
