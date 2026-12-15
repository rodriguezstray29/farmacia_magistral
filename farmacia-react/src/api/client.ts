const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://localhost:3000";

const LEGACY_ACCESS_TOKEN_KEY = "farmacia_access_token";
const LEGACY_REFRESH_TOKEN_KEY = "farmacia_refresh_token";

const STORAGE_KEYS = {
  admin: {
    access: "farmacia_access_token_admin",
    refresh: "farmacia_refresh_token_admin",
  },
  client: {
    access: "farmacia_access_token_client",
    refresh: "farmacia_refresh_token_client",
  },
} as const;

export type AuthSession = "admin" | "client";

export interface ApiError extends Error {
  status?: number;
  details?: unknown;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  sub?: number | string;
  type?: "user" | "customer";
  username?: string;
  exp?: number;
  iat?: number;
}

export function getSessionForPath(pathname: string = window.location.pathname): AuthSession {
  return pathname.startsWith("/admin") ? "admin" : "client";
}

export function sessionFromRole(role: "client" | "administrator"): AuthSession {
  return role === "administrator" ? "admin" : "client";
}

export function roleFromSession(session: AuthSession): "client" | "administrator" {
  return session === "admin" ? "administrator" : "client";
}

function sessionFromTokenType(type: unknown): AuthSession | null {
  if (type === "user") return "admin";
  if (type === "customer") return "client";
  return null;
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  localStorage.setItem(key, value);
}

function removeStorage(key: string) {
  localStorage.removeItem(key);
}

export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    return JSON.parse(atob(padded)) as JwtPayload;
  } catch {
    return null;
  }
}

export function normalizeJwtSub(sub: unknown): number | null {
  if (typeof sub === "number" && Number.isInteger(sub) && sub > 0) return sub;
  if (typeof sub === "string" && sub.trim() !== "" && /^\d+$/.test(sub.trim())) {
    const value = Number(sub.trim());
    if (Number.isInteger(value) && value > 0) return value;
  }
  return null;
}

function migrateLegacyTokens() {
  try {
    const legacyAccess = readStorage(LEGACY_ACCESS_TOKEN_KEY);
    const legacyRefresh = readStorage(LEGACY_REFRESH_TOKEN_KEY);
    if (!legacyAccess && !legacyRefresh) return;

    const payload = legacyAccess ? decodeJwtPayload(legacyAccess) : null;
    const session = sessionFromTokenType(payload?.type) ?? "client";
    const keys = STORAGE_KEYS[session];

    if (legacyAccess && !readStorage(keys.access)) writeStorage(keys.access, legacyAccess);
    if (legacyRefresh && !readStorage(keys.refresh)) writeStorage(keys.refresh, legacyRefresh);

    removeStorage(LEGACY_ACCESS_TOKEN_KEY);
    removeStorage(LEGACY_REFRESH_TOKEN_KEY);
  } catch {
    // No bloquear la app por una migración de storage.
  }
}

migrateLegacyTokens();

export function getAccessToken(session: AuthSession = getSessionForPath()): string | null {
  return readStorage(STORAGE_KEYS[session].access);
}

export function getRefreshToken(session: AuthSession = getSessionForPath()): string | null {
  return readStorage(STORAGE_KEYS[session].refresh);
}

export function setAuthTokens(tokens: AuthTokens, session?: AuthSession) {
  const resolvedSession = session ?? sessionFromTokenType(decodeJwtPayload(tokens.accessToken)?.type) ?? getSessionForPath();
  const keys = STORAGE_KEYS[resolvedSession];
  writeStorage(keys.access, tokens.accessToken);
  writeStorage(keys.refresh, tokens.refreshToken);
}

export function clearAuthTokens(session?: AuthSession) {
  if (session) {
    removeStorage(STORAGE_KEYS[session].access);
    removeStorage(STORAGE_KEYS[session].refresh);
    return;
  }
  const current = getSessionForPath();
  removeStorage(STORAGE_KEYS[current].access);
  removeStorage(STORAGE_KEYS[current].refresh);
}

export function clearAllAuthTokens() {
  (Object.keys(STORAGE_KEYS) as AuthSession[]).forEach((session) => {
    removeStorage(STORAGE_KEYS[session].access);
    removeStorage(STORAGE_KEYS[session].refresh);
  });
  removeStorage(LEGACY_ACCESS_TOKEN_KEY);
  removeStorage(LEGACY_REFRESH_TOKEN_KEY);
}

export function getCurrentSession(session: AuthSession = getSessionForPath()) {
  const accessToken = getAccessToken(session);
  if (!accessToken) return null;
  const payload = decodeJwtPayload(accessToken);
  const sub = normalizeJwtSub(payload?.sub);
  if (!payload?.type || sub === null) return null;
  return { accessToken, payload: { ...payload, sub } };
}

async function parseResponse(response: Response) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  const text = await response.text();
  return text || null;
}

function buildError(status: number, data: unknown): ApiError {
  const message =
    (typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof (data as { message?: unknown }).message === "string" &&
      (data as { message: string }).message) ||
    (Array.isArray((data as { message?: unknown })?.message)
      ? ((data as { message: string[] }).message[0] ?? "Error de solicitud")
      : "Error de solicitud");
  const error = new Error(message) as ApiError;
  error.status = status;
  error.details = data;
  return error;
}

async function refreshAccessToken(session: AuthSession): Promise<string | null> {
  const refreshToken = getRefreshToken(session);
  if (!refreshToken) return null;
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  if (!response.ok) {
    clearAuthTokens(session);
    return null;
  }
  const data = (await parseResponse(response)) as { accessToken?: string };
  if (!data?.accessToken) {
    clearAuthTokens(session);
    return null;
  }
  writeStorage(STORAGE_KEYS[session].access, data.accessToken);
  return data.accessToken;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { auth?: boolean | AuthSession; _retry?: boolean } = {},
): Promise<T> {
  const { auth = false, _retry = false, headers, ...rest } = options;
  const session: AuthSession | null = auth === false
    ? null
    : auth === true
      ? getSessionForPath()
      : auth;
  const finalHeaders = new Headers(headers);
  if (!finalHeaders.has("Content-Type") && rest.body) {
    finalHeaders.set("Content-Type", "application/json");
  }
  if (session) {
    const token = getAccessToken(session);
    if (token) finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: finalHeaders,
  });

  if (response.status === 401 && session && !_retry) {
    const newToken = await refreshAccessToken(session);
    if (newToken) {
      return apiRequest<T>(path, { ...options, _retry: true });
    }
  }

  const data = await parseResponse(response);
  if (!response.ok) {
    throw buildError(response.status, data);
  }
  return data as T;
}

export async function apiRequestBlob(
  path: string,
  options: RequestInit & { auth?: boolean | AuthSession; _retry?: boolean } = {},
): Promise<Blob> {
  const { auth = false, _retry = false, headers, ...rest } = options;
  const session: AuthSession | null = auth === false
    ? null
    : auth === true
      ? getSessionForPath()
      : auth;
  const finalHeaders = new Headers(headers);
  if (session) {
    const token = getAccessToken(session);
    if (token) finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: finalHeaders,
  });

  if (response.status === 401 && session && !_retry) {
    const newToken = await refreshAccessToken(session);
    if (newToken) {
      return apiRequestBlob(path, { ...options, _retry: true });
    }
  }

  if (!response.ok) {
    const data = await parseResponse(response);
    throw buildError(response.status, data);
  }
  return response.blob();
}

export interface PasswordForgotResponse {
  message: string;
  resetToken?: string;
}

export async function requestPasswordRecovery(identifier: string): Promise<PasswordForgotResponse> {
  return apiRequest<PasswordForgotResponse>("/auth/password/forgot", {
    method: "POST",
    body: JSON.stringify({ identifier: identifier.trim() }),
  });
}

export async function resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/auth/password/reset", {
    method: "POST",
    body: JSON.stringify({ token: token.trim(), newPassword }),
  });
}

export { API_BASE_URL };
