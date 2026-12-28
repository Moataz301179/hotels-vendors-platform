/**
 * Ana's WhatsApp destination must be an Egyptian number (country code 20).
 * The launcher is hidden and /whatsapp refuses to redirect unless this holds,
 * so a misconfigured non-Egyptian number can never be presented to a visitor.
 */
export function isEgyptianAnaNumber(value: string | undefined | null): boolean {
  const digits = (value ?? "").replace(/[^\d]/g, "");
  return /^20\d{9,11}$/.test(digits);
}
