const DEFAULT_SITE_URL = "https://ieee-svu-sb.vercel.app";

export const CONTACT_EMAIL = "svu.ieee.sb@gmail.com";
export const CONTACT_MAILTO = `mailto:${CONTACT_EMAIL}`;

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return DEFAULT_SITE_URL;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Resolves the canonical site origin for metadata, robots.txt, and sitemap.xml.
 * Checks `NEXT_PUBLIC_SITE_URL` first, then Vercel's built-in production and
 * preview host variables, falling back to the default IEEE SVU SB URL.
 */
export function getSiteUrl(): string {
  const candidate =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    DEFAULT_SITE_URL;

  const normalized = normalizeUrl(candidate);
  try {
    return new URL(normalized).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

