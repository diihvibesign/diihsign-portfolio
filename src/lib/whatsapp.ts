const DEFAULT_WHATSAPP_NUMBER = "5562994417487";

const WHATSAPP_NUMBER = (
  import.meta.env.VITE_WHATSAPP_NUMBER || DEFAULT_WHATSAPP_NUMBER
).replace(/\D/g, "");

/**
 * Builds an official WhatsApp Click-to-Chat URL with a pre-filled message.
 * Defaults to +55 (62) 99441-7487 and supports overriding via VITE_WHATSAPP_NUMBER.
 */
export function buildWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`;
}
