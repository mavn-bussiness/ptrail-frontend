import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ── Public API ──────────────────────────────────────────────────────────────
// No auth header, no 401 interceptor.
// Safe to call from unauthenticated pages (login, setup, root).
export const publicApi = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: { Accept: "application/json" },
});

// ── Authenticated API ────────────────────────────────────────────────────────
// Attaches Bearer token on every request.
// On 401 → clears token cookie and redirects to /login.
// Only use this inside authenticated pages/components.
export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: { Accept: "application/json" },
});

// ── Token helpers (cookie-based so Next.js middleware can read them) ─────────
const TOKEN_KEY = "ptrail_token";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export function setToken(token: string): void {
  if (typeof document === "undefined") return;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${TOKEN_KEY}=${encodeURIComponent(token)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}

export function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${TOKEN_KEY}=([^;]*)`)  
  );
  return match ? decodeURIComponent(match[1]) : null;
}

export function clearToken(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${TOKEN_KEY}=; path=/; max-age=0; SameSite=Lax`;
}

// ── Request interceptor: attach Bearer token ─────────────────────────────────
api.interceptors.request.use((config) => {
  // Let axios infer the correct Content-Type boundary for FormData.
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
    delete config.headers["content-type"];
  }

  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: handle 401 ─────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      clearToken();
      // Hard redirect — middleware will enforce /login on every subsequent request.
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);
