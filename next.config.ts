import type { NextConfig } from "next";

const DEFAULT_SUPABASE_HOSTNAME = "ahsuotyyaxdrrgxndjjl.supabase.co";

function getSupabaseHostnames(): string[] {
  const hostnames = new Set<string>([DEFAULT_SUPABASE_HOSTNAME]);
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.hostname) {
        hostnames.add(parsed.hostname);
      }
    } catch {
      // Ignore malformed build-time URL and retain default pattern.
    }
  }

  return Array.from(hostnames);
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  {
    key: "Content-Security-Policy",
    value:
      "frame-ancestors 'self' https://almonther.studio https://www.almonther.studio",
  },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: getSupabaseHostnames().map((hostname) => ({
      protocol: "https" as const,
      hostname,
      pathname: "/storage/v1/object/**",
    })),
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
