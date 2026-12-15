const OFFICIAL_WHATSAPP_URL = "https://wa.link/3msjsj";

const rawNumber = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.trim() ?? "";
const rawDefaultMessage = (import.meta.env.VITE_WHATSAPP_DEFAULT_MESSAGE as string | undefined)?.trim() ?? "";

export const WHATSAPP_NUMBER = rawNumber;
export const WHATSAPP_DEFAULT_MESSAGE =
  rawDefaultMessage || "Hola Farmacia Magistral, necesito información.";

export function getWhatsAppNumber(): string | null {
  const normalized = WHATSAPP_NUMBER.replace(/[^d]/g, "");
  return normalized ? normalized : null;
}

export function buildWhatsAppUrl(message?: string): string {
  const text = (message ?? "").trim();
  if (!text) return OFFICIAL_WHATSAPP_URL;
  const separator = OFFICIAL_WHATSAPP_URL.includes("?") ? "&" : "?";
  return `${OFFICIAL_WHATSAPP_URL}${separator}text=${encodeURIComponent(text)}`;
}
