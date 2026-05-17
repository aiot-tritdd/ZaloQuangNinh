import { getAccessToken } from 'zmp-sdk/apis';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

let _cachedToken = null;

async function getToken() {
  if (_cachedToken) return _cachedToken;
  try {
    _cachedToken = await getAccessToken();
  } catch {
    // Outside Zalo environment (dev/test) — use demo token from localStorage
    _cachedToken = localStorage.getItem('demo_token') || 'demo';
  }
  return _cachedToken;
}

async function apiFetch(path, options = {}) {
  const token = await getToken();
  const res = await fetch(`${BASE_URL}/api/v1${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Tenant-Id': 'btqn',
      ...options.headers,
    },
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${path}`);
  return res.json();
}

export const museumApi = {
  getArtifacts: () => apiFetch('/museum/artifacts'),
  getArtifact: (id) => apiFetch(`/museum/artifacts/${id}`),
  getTours: () => apiFetch('/museum/tours'),
  getTour: (id) => apiFetch(`/museum/tours/${id}`),
  completeTour: (id) => apiFetch(`/museum/tours/${id}/complete`, { method: 'POST' }),
  getMyTickets: () => apiFetch('/museum/tickets'),
};
