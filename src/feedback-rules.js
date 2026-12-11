/**
 * The feedback box's text rules, shared by the app (checked before Send,
 * so a refusal costs no Turnstile token) and the Worker (checked again,
 * because a request needn't come from the app).
 */

export const MIN_LENGTH = 10;
export const MAX_LENGTH = 2000;

const LINK = /https?:\/\/|www\./i;
const HTML = /<[a-z!/][^>]*>/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Why a message can't be sent, or null if it can
 * @param {{ message: unknown, email?: unknown }} feedback
 * @returns {string | null}
 */
export function checkFeedback({ message, email }) {
  const text = typeof message === "string" ? message.trim() : "";
  if (text.length < MIN_LENGTH) return "Please write at least 10 characters.";
  if (text.length > MAX_LENGTH) return "Please keep it under 2000 characters.";
  if (LINK.test(text)) return "Links aren't allowed: please remove them";
  if (HTML.test(text)) return "Text only, please: no HTML.";
  const address = typeof email === "string" ? email.trim() : "";
  if (address && (address.length >= 254 || !EMAIL.test(address)))
    return "That email doesn't look right.";
  return null;
}
