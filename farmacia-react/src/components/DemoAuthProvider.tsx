import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { DemoAuthContext, type AuthUser, type DemoAuthContextValue, type DemoRole } from "../contexts/demoAuthContext";
import {
  apiRequest,
  clearAuthTokens,
  decodeJwtPayload,
  getAccessToken,
  getRefreshToken,
  getSessionForPath,
  normalizeJwtSub,
  sessionFromRole,
  setAuthTokens,
  type AuthSession,
  type AuthTokens,
} from "../api/client";

function userFromToken(token: string | null): AuthUser | null {
  if (!token) return null;
  const payload = decodeJwtPayload(token);
  const sub = normalizeJwtSub(payload?.sub);
  if (!payload || (payload.type !== "user" && payload.type !== "customer") || sub === null) {
    return null;
  }
  return {
    sub,
    type: payload.type,
    username: typeof payload.username === "string" ? payload.username : undefined,
  };
}

function readSessionUser(session: AuthSession): AuthUser | null {
  const access = getAccessToken(session);
  const refresh = getRefreshToken(session);
  const user = userFromToken(access);
  if (user) return user;
  // Si hay refresh pero access inválido/ausente, no forzamos borrado aquí; el refresh lo resolverá al usar la API.
  if (!access && refresh) return null;
  return null;
}

export function DemoAuthProvider({ children }: { children: ReactNode }) {
  const [adminUser, setAdminUser] = useState<AuthUser | null>(() => readSessionUser("admin"));
  const [clientUser, setClientUser] = useState<AuthUser | null>(() => readSessionUser("client"));

  const syncFromStorage = useCallback(() => {
    setAdminUser(readSessionUser("admin"));
    setClientUser(readSessionUser("client"));
  }, []);

  useEffect(() => {
    // Limpia tokens corruptos/inconsistentes por sesión.
    (["admin", "client"] as AuthSession[]).forEach((session) => {
      const access = getAccessToken(session);
      const refresh = getRefreshToken(session);
      if (access && !userFromToken(access)) {
        // access inválido: conservar refresh para intento de refresh vía apiRequest; no borrar agresivamente.
      }
      if (!access && refresh) {
        // sin access pero con refresh: dejar que apiRequest recupere en el próximo request.
      }
      if (!access && !refresh) {
        // nada que hacer
      }
    });

    const onStorage = (event: StorageEvent) => {
      if (!event.key) {
        syncFromStorage();
        return;
      }
      if (event.key.includes("farmacia_access_token") || event.key.includes("farmacia_refresh_token")) {
        syncFromStorage();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [syncFromStorage]);

  const loginWithCredentials = useCallback(
    async (
      username: string,
      password: string,
      expectedRole: DemoRole,
      captchaId: string,
      captchaAnswer: string,
    ) => {
      const session = sessionFromRole(expectedRole);
      const tokens = await apiRequest<AuthTokens>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password, captchaId, captchaAnswer }),
      });
      const payload = decodeJwtPayload(tokens.accessToken);
      const tokenSession = payload?.type === "user" ? "admin" : payload?.type === "customer" ? "client" : null;
      const expectedSession = session;

      if (!tokenSession || tokenSession !== expectedSession) {
        // No guardar token en la sesión equivocada.
        clearAuthTokens(expectedSession);
        throw new Error(
          expectedRole === "administrator"
            ? "La cuenta no tiene acceso administrativo."
            : "Debes iniciar sesión con una cuenta de cliente.",
        );
      }

      setAuthTokens(tokens, expectedSession);
      const nextUser = userFromToken(tokens.accessToken);
      if (expectedSession === "admin") setAdminUser(nextUser);
      else setClientUser(nextUser);
    },
    [],
  );

  const logout = useCallback(async (role?: DemoRole) => {
    const session: AuthSession = role ? sessionFromRole(role) : getSessionForPath();
    const refreshToken = getRefreshToken(session);
    clearAuthTokens(session);
    if (session === "admin") setAdminUser(null);
    else setClientUser(null);

    if (refreshToken) {
      try {
        await apiRequest("/auth/logout", {
          method: "POST",
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        // La sesión local ya se cerró aunque falle la revocación remota.
      }
    }
  }, []);

  const value = useMemo<DemoAuthContextValue>(() => {
    const activeSession = getSessionForPath();
    const activeUser = activeSession === "admin" ? adminUser : clientUser;
    const activeRole: DemoRole | null = activeUser
      ? (activeSession === "admin" ? "administrator" : "client")
      : null;
    return {
      role: activeRole,
      user: activeUser,
      adminUser,
      clientUser,
      hasRole: (role: DemoRole) => (role === "administrator" ? !!adminUser : !!clientUser),
      loginWithCredentials,
      logout,
    };
  }, [adminUser, clientUser, loginWithCredentials, logout]);

  return (
    <DemoAuthContext.Provider value={value}>
      {children}
    </DemoAuthContext.Provider>
  );
}
