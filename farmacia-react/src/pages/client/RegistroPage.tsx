import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../../api/client";
import { CaptchaField } from "../../components/CaptchaField";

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

// Muestra el formulario de registro.
export function RegistroPage() {
  const navigate = useNavigate();
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [password, setPassword] = useState("");
  const [captchaId, setCaptchaId] = useState("");
  const [captchaImage, setCaptchaImage] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);

  const cargarCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const data = await apiRequest<{ captchaId: string; image: string }>("/auth/captcha");
      setCaptchaId(data.captchaId);
      setCaptchaImage(data.image);
      setCaptchaAnswer("");
    } catch {
      setError("No se pudo cargar el CAPTCHA. Intenta actualizarlo.");
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarCaptcha();
  }, [cargarCaptcha]);

  const passwordStrength = getPasswordStrength(password);
  const hasMinLength = password.length >= 8;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  // Registra la cuenta del cliente en el backend.
  async function registrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensaje("");
    setError("");
    if (getPasswordStrength(password) === "debil") {
      setError("La contraseña es débil. Usa al menos 8 caracteres y combina letras, números o símbolos.");
      return;
    }
    if (!captchaId || !captchaAnswer.trim()) {
      setError("Completa el código CAPTCHA.");
      return;
    }
    setCargando(true);
    const form = new FormData(event.currentTarget);
    const payload = {
      nombre_completo: String(form.get("nombre") ?? "").trim(),
      ci: String(form.get("ci") ?? "").trim(),
      correo_electronico: String(form.get("email") ?? "").trim() || undefined,
      telefono: String(form.get("telefono") ?? "").trim(),
      password,
      captchaId,
      captchaAnswer: captchaAnswer.trim(),
    };

    try {
      await apiRequest("/auth/register/customer", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setMensaje("Cuenta creada correctamente. Ya puedes iniciar sesión.");
      setTimeout(() => navigate("/login"), 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la cuenta.");
      await cargarCaptcha();
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="register-page">
      <div className="login-backdrop" aria-hidden="true" />
      <section className="login-layout register-layout">
        <section className="login-form-panel">
          <div className="login-card">
            <p className="login-eyebrow">Cuenta de cliente</p>
            <h1 id="register-title">Crear cuenta</h1>
            <p className="login-description">
              Completa tus datos para registrarte en la farmacia.
            </p>
            <form className="data-form login-form" onSubmit={registrar}>
              <div className="login-field">
                <label htmlFor="register-nombre">Nombre completo</label>
                <input id="register-nombre" name="nombre" autoComplete="name" required />
              </div>
              <div className="login-field">
                <label htmlFor="register-ci">Carnet de identidad (CI)</label>
                <input id="register-ci" name="ci" autoComplete="off" required />
              </div>
              <div className="login-field">
                <label htmlFor="register-email">Correo electrónico</label>
                <input id="register-email" name="email" type="email" autoComplete="email" />
              </div>
              <div className="login-field">
                <label htmlFor="register-telefono">Teléfono</label>
                <input id="register-telefono" name="telefono" type="tel" autoComplete="tel" required />
              </div>
              <div className="login-field">
                <label htmlFor="register-password">Contraseña</label>
                <input
                  id="register-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-describedby="register-password-strength"
                />
                <div id="register-password-strength" aria-live="polite" style={{ marginTop: "0.5rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "0.25rem" }}>
                    <span>Fortaleza de contraseña</span>
                    <strong style={{ color: strengthColor(passwordStrength) }}>
                      {password ? strengthLabel(passwordStrength) : "Sin evaluar"}
                    </strong>
                  </div>
                  <div style={{ height: "8px", background: "#e9ecef", borderRadius: "999px", overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${strengthPercent(passwordStrength, password)}%`,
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
              </div>

              <CaptchaField
                captchaId={captchaId}
                image={captchaImage}
                value={captchaAnswer}
                loading={captchaLoading}
                onChange={setCaptchaAnswer}
                onRefresh={() => void cargarCaptcha()}
              />

              {mensaje && <p className="form-status" role="status">{mensaje}</p>}
              {error && <p className="form-status" role="alert">{error}</p>}
              <button className="button-primary" type="submit" disabled={cargando}>
                {cargando ? "Creando cuenta..." : "Crear cuenta"}
              </button>
            </form>
            <p className="form-helper">
              ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
            </p>
          </div>
        </section>
      </section>
    </main>
  );
}
