import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database.types";
import { getSupabaseEnv } from "./client";

/**
 * Refreshes the Supabase Auth session cookie on incoming requests.
 * Call this from Next.js `proxy.ts` / `middleware.ts` when protecting routes
 * or keeping SSR auth cookies fresh.
 *
 * Backward compatible: existing callers keep receiving only the response.
 * New callers that also need the server-verified user should use
 * `updateSessionWithUser` below so `auth.getUser()` is not called twice.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const { supabaseResponse } = await updateSessionWithUser(request);
  return supabaseResponse;
}

/**
 * Same session refresh as `updateSession`, additionally returning the
 * server-verified user from the single `supabase.auth.getUser()` call that
 * refreshes the session. This lets the proxy make auth decisions without a
 * duplicate authentication request. `user` is `null` when there is no valid
 * session or verification fails (fail closed for protected routes).
 */
export async function updateSessionWithUser(
  request: NextRequest
): Promise<{ supabaseResponse: NextResponse; user: User | null }> {
  let supabaseResponse = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Refreshes the auth token if expired and verifies the user server-side.
  // Do not remove or replace with `getSession()` when using SSR auth: only
  // `getUser()` re-validates the session against Supabase Auth.
  let user: User | null = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    user = error ? null : (data.user ?? null);
  } catch {
    user = null;
  }

  return { supabaseResponse, user };
}

