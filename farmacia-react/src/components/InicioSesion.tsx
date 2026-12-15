import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
const logoFarmacia = "/ImaginesDesign/Logo.png";
import { useDemoAuth } from "./useDemoAuth";
import type { DemoRole } from "../contexts/demoAuthContext";
import { apiRequest } from "../api/client";
import { CaptchaField } from "./CaptchaField";

interface InicioSesionProps {
  onVolverCatalogo?: () => void;
  role?: DemoRole;
}

// Gestiona el formulario de acceso según el rol.
function InicioSesion({
  onVolverCatalogo,
  role = "client",
}: InicioSesionProps) {
  const navigate = useNavigate();
  const { loginWithCredentials } = useDemoAuth();
  const [identificador, setIdentificador] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  const [captchaId, setCaptchaId] = useState("");
  const [captchaImage, setCaptchaImage] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const esAdministrador = role === "administrator";

  const cargarCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const data = await apiRequest<{ captchaId: string; image: string }>("/auth/captcha");
      setCaptchaId(data.captchaId);
      setCaptchaImage(data.image);
      setCaptchaAnswer("");
    } catch {
      setMensaje("No se pudo cargar el CAPTCHA. Intenta actualizarlo.");
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarCaptcha();
  }, [cargarCaptcha]);

  // Valida las credenciales e inicia la sesión.
  async function manejarEnvio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMensaje("");
    if (!captchaId || !captchaAnswer.trim()) {
      setMensaje("Completa el código CAPTCHA.");
      return;
    }
    setCargando(true);
    try {
      await loginWithCredentials(identificador.trim(), contrasena, role, captchaId, captchaAnswer.trim());
      navigate(esAdministrador ? "/admin" : "/cuenta");
    } catch (error) {
      const texto =
        error instanceof Error
          ? error.message
          : "No se pudo iniciar sesión.";
      setMensaje(texto);
      await cargarCaptcha();
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="login-page" aria-labelledby="login-title">
      <div className="login-backdrop" aria-hidden="true" />
      <section className="login-layout">
        <aside className="login-brand-panel">
          <Link className="login-brand-head" to="/" aria-label="Farmacias Magistral, inicio">
            <span className="login-brand-name">
              <strong>
                Farmacias <span>Magistral</span>
              </strong>
            </span>
          </Link>
          <div className="login-brand-center">
            <img className="login-brand-logo" src={logoFarmacia} alt="Farmacia Magistral" />
            <strong className="login-brand-title">
              Farmacia <span>Magistral</span>
            </strong>
            <small className="login-brand-slogan">Tu salud, nuestra prioridad</small>
          </div>
          <p className="login-brand-note">
            {esAdministrador
              ? "Acceso para el personal de la farmacia."
              : "Un espacio cercano y confiable para cuidar de tu salud."}
          </p>
        </aside>

        <section className="login-form-panel">
          <div className="login-card">
            <p className="login-eyebrow">
              {esAdministrador ? "Acceso de personal" : "Acceso de clientes"}
            </p>
            <h1 id="login-title">
              {esAdministrador ? "Bienvenido al panel" : "Te damos la bienvenida"}
            </h1>
            <p className="login-description">
              {esAdministrador
                ? "Ingresa tus credenciales para acceder al panel de administración."
                : "Ingresa tus datos para acceder a tu cuenta."}
            </p>
            <p className="login-demo-hint">
              <strong>Acceso con cuenta real</strong>
              <span>
                {esAdministrador
                  ? "Usa tu usuario y contraseña de administrador."
                  : "Usa tu CI o correo y tu contraseña registrada."}
              </span>
            </p>

            <form className="login-form" onSubmit={manejarEnvio}>
              <div className="login-field">
                <label htmlFor="login-identifier">
                  {esAdministrador ? "Nombre de usuario" : "Carnet de identidad (CI) o correo"}
                </label>
                <input
                  id="login-identifier"
                  name={esAdministrador ? "username" : "ci"}
                  type="text"
                  autoComplete="username"
                  value={identificador}
                  onChange={(event) => setIdentificador(event.target.value)}
                  placeholder={
                    esAdministrador
                      ? "Ingresa tu usuario de administrador"
                      : "Ingresa tu CI o correo"
                  }
                  required
                />
              </div>

              <div className="login-field">
                <label htmlFor="login-password">Contraseña</label>
                <div className="password-field">
                  <input
                    id="login-password"
                    name="password"
                    type={mostrarContrasena ? "text" : "password"}
                    autoComplete="current-password"
                    value={contrasena}
                    onChange={(event) => setContrasena(event.target.value)}
                    placeholder="Ingresa tu contraseña"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarContrasena((mostrar) => !mostrar)}
                    aria-label={
                      mostrarContrasena
                        ? "Ocultar contraseña"
                        : "Mostrar contraseña"
                    }
                  >
                    {mostrarContrasena ? "Ocultar" : "Mostrar"}
                  </button>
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

              {mensaje && (
                <p className="login-status" role="status">
                  {mensaje}
                </p>
              )}

              <div className="login-options">
                {!esAdministrador && (
                  <label>
                    <input type="checkbox" />
                    Recordarme
                  </label>
                )}
                <Link to="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link>
              </div>

              <button className="button-primary" type="submit" disabled={cargando}>
                {cargando ? "Ingresando..." : "Iniciar sesión"}
              </button>
            </form>

            <p className="login-footnote">
              {esAdministrador ? (
                <>
                  ¿Eres cliente? <Link to="/login">Acceso de clientes</Link>
                </>
              ) : (
                <>
                  ¿Aún no tienes cuenta? <Link to="/registro">Crear cuenta</Link>
                </>
              )}
            </p>

            <button
              className="login-back-button"
              type="button"
              onClick={onVolverCatalogo ?? (() => navigate("/"))}
            >
              Volver al catálogo
            </button>
          </div>
        </section>
      </section>
    </main>
  );
}

// Muestra el acceso para clientes.
export function InicioSesionCliente({
  onVolverCatalogo,
}: Pick<InicioSesionProps, "onVolverCatalogo">) {
  return (
    <InicioSesion
      role="client"
      onVolverCatalogo={onVolverCatalogo}
    />
  );
}

// Muestra el acceso para administradores.
export function InicioSesionAdministrador() {
  return <InicioSesion role="administrator" />;
}

export default InicioSesion;
