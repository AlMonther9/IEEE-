import { NextResponse, type NextRequest } from "next/server";
import { updateSessionWithUser } from "@/lib/supabase/middleware";

/**
 * Next.js 16 proxy (formerly middleware) for Supabase SSR session refresh
 * and authentication-based route protection.
 *
 * Authentication only: reaching a protected route proves a verified Supabase
 * user, not admin authorization. Role checks remain in pages/services/RLS.
 */

const PROTECTED_SEGMENTS = ["/profile", "/admin", "/dashboard"] as const;
const AUTH_ONLY_PATHS = ["/login", "/create-account"] as const;

function isExactOrNested(pathname: string, segment: string): boolean {
  return pathname === segment || pathname.startsWith(`${segment}/`);
}

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_SEGMENTS.some((segment) => isExactOrNested(pathname, segment));
}

function isAuthOnlyPath(pathname: string): boolean {
  return AUTH_ONLY_PATHS.some((path) => pathname === path);
}

function withNoStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

/**
 * Builds a redirect that preserves every cookie (including attributes)
 * written to `source` during session refresh, so refreshed Supabase auth
 * cookies and tokens are never discarded on redirects.
 */
function redirectPreservingCookies(
  request: NextRequest,
  source: NextResponse,
  pathname: string,
  searchParams?: (url: URL) => void
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  searchParams?.(url);

  const redirect = NextResponse.redirect(url);
  source.cookies.getAll().forEach((cookie) => {
    const { name, value, ...options } = cookie;
    redirect.cookies.set(name, value, options);
  });

  return withNoStore(redirect);
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Never serve internal PostgREST/RPC schema docs in production.
  if (pathname === "/openapi.json") {
    if (process.env.NODE_ENV === "production") {
      return withNoStore(new NextResponse("Not Found", { status: 404 }));
    }
    return NextResponse.next({ request });
  }

  const protectedPath = isProtectedPath(pathname);
  const authOnlyPath = isAuthOnlyPath(pathname);

  let supabaseResponse: NextResponse;
  let user: { id: string } | null;

  try {
    // One server-verified `auth.getUser()` call both refreshes the session
    // cookies and yields the user used for the decisions below.
    const refreshed = await updateSessionWithUser(request);
    supabaseResponse = refreshed.supabaseResponse;
    user = refreshed.user;
  } catch {
    // Fail closed: an unverifiable session (e.g. missing env/config error)
    // never grants access to protected routes.
    if (protectedPath) {
      return withNoStore(
        NextResponse.redirect(
          new URL(`/login?next=${encodeURIComponent(pathname)}`, request.url)
        )
      );
    }
    return NextResponse.next({ request });
  }

  if (protectedPath) {
    if (!user) {
      return redirectPreservingCookies(request, supabaseResponse, "/login", (url) => {
        url.searchParams.set("next", pathname);
      });
    }
    return withNoStore(supabaseResponse);
  }

  if (authOnlyPath && user) {
    return redirectPreservingCookies(request, supabaseResponse, "/");
  }

  // Public routes, auth callbacks (`/auth/confirm`), password recovery
  // (`/reset-password`), and `/api-docs` (whose page keeps its own
  // production restriction) pass through with refreshed cookies intact.
  if (authOnlyPath) {
    return withNoStore(supabaseResponse);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Run on all paths except Next.js internals, static assets, and API
     * endpoints, which do not need a proxy session refresh.
     */
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
