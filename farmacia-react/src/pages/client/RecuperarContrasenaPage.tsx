import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { requestPasswordRecovery, resetPassword } from "../../api/client";

type Mode = "solicitar" | "restablecer";
type PasswordStrength = "debil" | "intermedia" | "fuerte";

function getPasswordStrength(password: string): PasswordStrength {
  if (!password || password.length < 8) return "debil";
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const categories = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;

  if (password.length >= 10 && categories >= 3) return "fuerte";
  if (password.length >= 8 && categories >= 2) return "intermedia";
  return "debil";
}

function strengthLabel(strength: PasswordStrength): string {
  if (strength === "fuerte") return "Fuerte";
  if (strength === "intermedia") return "Intermedia";
  return "Débil";
}

function strengthColor(strength: PasswordStrength): string {
  if (strength === "fuerte") return "#267345";
  if (strength === "intermedia") return "#b26a00";
  return "#c62828";
}

function strengthPercent(strength: PasswordStrength, password: string): number {
  if (!password) return 0;
  if (strength === "fuerte") return 100;
  if (strength === "intermedia") return 66;
  return 33;
}

export function RecuperarContrasenaPage() {
  const [mode, setMode] = useState<Mode>("solicitar");

  const [identifier, setIdentifier] = useState("");
  const [solicitudMensaje, setSolicitudMensaje] = useState("");
  const [solicitudError, setSolicitudError] = useState("");
  const [solicitudCargando, setSolicitudCargando] = useState(false);
  const [solicitudEnviada, setSolicitudEnviada] = useState(false);

  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [resetMensaje, setResetMensaje] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetCargando, setResetCargando] = useState(false);
  const [resetOk, setResetOk] = useState(false);

  const passwordStrength = getPasswordStrength(newPassword);
  const hasMinLength = newPassword.length >= 8;
  const hasLower = /[a-z]/.test(newPassword);
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);
  const hasSymbol = /[^A-Za-z0-9]/.test(newPassword);

  async function manejarSolicitud(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSolicitudMensaje("");
    setSolicitudError("");
    const value = identifier.trim();
    if (!value) {
      setSolicitudError("Ingresa tu CI, correo o usuario.");
      return;
    }
    setSolicitudCargando(true);
    try {
      const res = await requestPasswordRecovery(value);
      setSolicitudMensaje(
        res?.message || "Si la cuenta existe, se generó una solicitud de recuperación."
      );
      setSolicitudEnviada(true);
      // No se muestra el token por seguridad, aunque el backend lo devuelva en entorno de desarrollo.
    } catch (err) {
      setSolicitudError(
        err instanceof Error ? err.message : "No se pudo procesar la solicitud de recuperación."
      );
    } finally {
      setSolicitudCargando(false);
    }
  }

  async function manejarReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResetMensaje("");
    setResetError("");

    const tokenValue = token.trim();
    if (!tokenValue) {
      setResetError("Ingresa el token de recuperación.");
      return;
    }
    if (!newPassword) {
      setResetError("Ingresa la nueva contraseña.");
      return;
    }
    if (getPasswordStrength(newPassword) === "debil") {
      setResetError("La contraseña es débil. Usa al menos 8 caracteres y combina letras, números o símbolos.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError("Las contraseñas no coinciden.");
      return;
    }

    setResetCargando(true);
    try {
      const res = await resetPassword(tokenValue, newPassword);
      setResetMensaje(res?.message || "Contraseña actualizada correctamente.");
      setResetOk(true);
      setNewPassword("");
      setConfirmPassword("");
      setToken("");
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : "No se pudo restablecer la contraseña."
      );
    } finally {
      setResetCargando(false);
    }
  }

  return (
    <main className="form-page container">
      <section className="form-card" aria-labelledby="recovery-title">
        <p className="eyebrow">Seguridad de la cuenta</p>
        <h1 id="recovery-title">Recuperar contraseña</h1>
        <p className="section-description">
          Solicita una recuperación con tu identificador y luego restablece tu contraseña con el token recibido.
        </p>

        <div className="login-options" style={{ marginBottom: "1rem", gap: "0.75rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className={mode === "solicitar" ? "button-primary" : "button-secondary"}
            onClick={() => setMode("solicitar")}
          >
            Solicitar recuperación
          </button>
          <button
            type="button"
            className={mode === "restablecer" ? "button-primary" : "button-secondary"}
            onClick={() => setMode("restablecer")}
          >
            Tengo un token
          </button>
        </div>

        {mode === "solicitar" && (
          <form className="data-form" onSubmit={manejarSolicitud}>
            <label>
              CI, correo o usuario
              <input
                name="identifier"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                placeholder="Ingresa tu CI, correo o usuario"
                required
              />
            </label>

            {solicitudError && <p className="form-status" role="alert">{solicitudError}</p>}
            {solicitudMensaje && <p className="form-status" role="status">{solicitudMensaje}</p>}

            <button className="button-primary" type="submit" disabled={solicitudCargando}>
              {solicitudCargando ? "Enviando solicitud..." : "Solicitar recuperación"}
            </button>

            {solicitudEnviada && (
              <p className="form-note">
                Si la cuenta existe, el sistema generó la solicitud. Revisa el canal de recuperación configurado.
                Cuando tengas el token, usa la opción <strong>"Tengo un token"</strong> para restablecer tu contraseña.
              </p>
            )}
          </form>
        )}

        {mode === "restablecer" && (
          <form className="data-form" onSubmit={manejarReset}>
            <label>
              Token de recuperación
              <input
                name="token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                autoComplete="one-time-code"
                placeholder="Pega el token de recuperación"
                required
              />
            </label>

            <label>
              Nueva contraseña
              <div className="password-field">
                <input
                  name="newPassword"
                  type={mostrarContrasena ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres, segura"
                  required
                  aria-describedby="reset-password-strength"
                />
                <button
                  type="button"
                  onClick={() => setMostrarContrasena((v) => !v)}
                  aria-label={mostrarContrasena ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {mostrarContrasena ? "Ocultar" : "Mostrar"}
                </button>
              </div>
            </label>

            <div id="reset-password-strength" aria-live="polite">
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "0.25rem" }}>
                <span>Fortaleza de contraseña</span>
                <strong style={{ color: strengthColor(passwordStrength) }}>
                  {newPassword ? strengthLabel(passwordStrength) : "Sin evaluar"}
                </strong>
              </div>
              <div style={{ height: "8px", background: "#e9ecef", borderRadius: "999px", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${strengthPercent(passwordStrength, newPassword)}%`,
                    height: "100%",
                    background: strengthColor(passwordStrength),
                    transition: "width 0.2s ease",
                  }}
                />
              </div>
              <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.1rem", fontSize: "0.82rem", lineHeight: 1.4 }}>
                <li style={{ color: hasMinLength ? "#267345" : "#6c757d" }}>Mínimo 8 caracteres</li>
                <li style={{ color: hasUpper ? "#267345" : "#6c757d" }}>Una letra mayúscula (A-Z)</li>
                <li style={{ color: hasLower ? "#267345" : "#6c757d" }}>Una letra minúscula (a-z)</li>
                <li style={{ color: hasNumber ? "#267345" : "#6c757d" }}>Un número (0-9)</li>
                <li style={{ color: hasSymbol ? "#267345" : "#6c757d" }}>Un símbolo (ej. ! @ #)</li>
              </ul>
            </div>

            <label>
              Confirmar nueva contraseña
              <input
                name="confirmPassword"
                type={mostrarContrasena ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Repite la nueva contraseña"
                required
              />
            </label>

            <p className="form-note">
              La contraseña debe cumplir los requisitos de seguridad del sistema (mínimo 8 caracteres y combinar letras, números o símbolos; nivel intermedia o fuerte).
            </p>

            {resetError && <p className="form-status" role="alert">{resetError}</p>}
            {resetMensaje && <p className="form-status" role="status">{resetMensaje}</p>}

            <button className="button-primary" type="submit" disabled={resetCargando || resetOk}>
              {resetCargando ? "Actualizando contraseña..." : resetOk ? "Contraseña actualizada" : "Restablecer contraseña"}
            </button>
          </form>
        )}

        <div className="form-actions" style={{ marginTop: "1rem" }}>
          <Link className="button-secondary" to="/login">Volver al inicio de sesión</Link>
          <Link className="button-secondary" to="/login-admin">Acceso administrativo</Link>
        </div>
      </section>
    </main>
  );
}
