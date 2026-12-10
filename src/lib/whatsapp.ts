/**
 * Normalizes an Indonesian phone number to international digits: "0812-3456 7890" and
 * "+62 812..." both become "628123456789". Returns null when it cannot be a valid number.
 */
export function normalizeWhatsApp(input: string): string | null {
  let digits = input.replace(/[^\d]/g, "");
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  if (digits.startsWith("8")) digits = `62${digits}`;
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

/** Plain chat link. Never a prefilled message (CLAUDE.md section 2). */
export function whatsAppLink(number: string): string {
  const digits = normalizeWhatsApp(number);
  if (!digits) throw new Error("Invalid WhatsApp number in site settings");
  return `https://wa.me/${digits}`;
}
