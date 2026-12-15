import { createContext } from "react";

export type DemoRole = "client" | "administrator";

export interface AuthUser {
  sub: number;
  type: "user" | "customer";
  username?: string;
}

export interface DemoAuthContextValue {
  /** Sesión activa según la ruta actual (compatibilidad). */
  role: DemoRole | null;
  /** Usuario activo según la ruta actual (compatibilidad). */
  user: AuthUser | null;
  adminUser: AuthUser | null;
  clientUser: AuthUser | null;
  hasRole: (role: DemoRole) => boolean;
  loginWithCredentials: (
    username: string,
    password: string,
    expectedRole: DemoRole,
    captchaId: string,
    captchaAnswer: string,
  ) => Promise<void>;
  logout: (role?: DemoRole) => Promise<void>;
}

export const DemoAuthContext = createContext<DemoAuthContextValue | null>(null);
