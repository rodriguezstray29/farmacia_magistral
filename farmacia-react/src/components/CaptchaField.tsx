interface CaptchaFieldProps {
  captchaId: string;
  image: string;
  value: string;
  loading?: boolean;
  onChange: (value: string) => void;
  onRefresh: () => void;
}

export function CaptchaField({
  captchaId,
  image,
  value,
  loading = false,
  onChange,
  onRefresh,
}: CaptchaFieldProps) {
  return (
    <div className="login-field">
      <label htmlFor={`captcha-${captchaId || "nuevo"}`}>Código de verificación</label>
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap" }}>
        {image ? (
          <img
            src={image}
            alt="CAPTCHA visual"
            width={220}
            height={70}
            style={{ borderRadius: "8px", border: "1px solid #d1d5db", background: "#f8fafc" }}
          />
        ) : (
          <div
            aria-hidden="true"
            style={{ width: 220, height: 70, borderRadius: "8px", border: "1px solid #d1d5db", background: "#f3f4f6" }}
          />
        )}
        <button
          type="button"
          className="button-secondary"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Actualizar CAPTCHA"
        >
          {loading ? "Cargando..." : "Actualizar"}
        </button>
      </div>
      <input
        id={`captcha-${captchaId || "nuevo"}`}
        name="captchaAnswer"
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Escribe los caracteres de la imagen"
        autoComplete="off"
        required
      />
      <small style={{ display: "block", marginTop: "0.4rem", color: "#6b7280" }}>
        Escribe las letras y números que ves en la imagen.
      </small>
    </div>
  );
}
