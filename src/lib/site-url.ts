import "server-only";
import { headers } from "next/headers";

/**
 * The public base URL of the site, e.g. "https://jobbligaen.example.no".
 * Uses SITE_URL if set (useful for a custom domain), otherwise the address the request came in on.
 */
export async function getSiteUrl() {
  const configured = process.env.SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (/^(localhost|127\.|\[::1\])/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}
