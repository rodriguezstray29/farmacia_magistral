import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import type { DemoRole } from "../contexts/demoAuthContext";
import { useDemoAuth } from "./useDemoAuth";

interface RequireDemoRoleProps {
  role: DemoRole;
  children: ReactNode;
}

// Restringe el acceso segun el rol requerido.
function RequireDemoRole({ role, children }: RequireDemoRoleProps) {
  const auth = useDemoAuth();
  if (!auth.hasRole(role)) {
    return (
      <Navigate
        to={role === "client" ? "/login" : "/admin/login"}
        replace
      />
    );
  }

  return children;
}

export default RequireDemoRole;
