import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

const DISALLOWED_PATHS = [
  "/admin",
  "/admin/",
  "/profile",
  "/profile/",
  "/dashboard",
  "/dashboard/",
  "/auth/",
  "/api-docs",
  "/openapi.json",
  "/login",
  "/create-account",
  "/reset-password",
];

const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOWED_PATHS,
      },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: DISALLOWED_PATHS,
      })),
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
