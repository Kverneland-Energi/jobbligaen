/**
 * Minimal auth helpers. Uses Web Crypto only, so it also runs in middleware (edge runtime).
 *
 * - Admin: one shared password (ADMIN_PASSWORD). A successful login sets an HMAC-signed,
 *   expiring cookie.
 * - Players: on submitting picks they get a random edit token; only its SHA-256 hash is stored.
 */

export const ADMIN_COOKIE = "jl_admin";
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 30;
export const editCookieName = (seasonId: number) => `jl_edit_${seasonId}`;

const encoder = new TextEncoder();

function toHex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET must be set (at least 16 characters)");
  return s;
}

async function hmac(value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function checkAdminPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  // Compare HMACs so length differences do not leak timing.
  return safeEqual(await hmac(`pw:${password}`), await hmac(`pw:${expected}`));
}

export async function createAdminSession() {
  const expires = Math.floor(Date.now() / 1000) + ADMIN_SESSION_SECONDS;
  return `${expires}.${await hmac(`admin:${expires}`)}`;
}

export async function verifyAdminSession(value: string | undefined) {
  if (!value) return false;
  const [expires, sig] = value.split(".");
  if (!expires || !sig || Number(expires) < Date.now() / 1000) return false;
  return safeEqual(sig, await hmac(`admin:${expires}`));
}

export function newEditToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return toHex(bytes.buffer);
}

export async function hashEditToken(token: string) {
  return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(token)));
}
