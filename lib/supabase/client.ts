import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export type TypedSupabaseClient = SupabaseClient<Database>;

/**
 * Returns the public Supabase configuration from environment variables.
 * Keeps `NEXT_PUBLIC_` variables because the browser talks directly to
 * Supabase with RLS, and also accepts Vercel/Supabase publishable-key aliases.
 */
export function getSupabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
  )?.trim();

  if (!url || !anonKey) {
    throw new Error(
      "Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) in .env.local or your deployment environment (see .env.example)."
    );
  }

  return { url, anonKey };
}

/**
 * Creates (or reuses the singleton) typed Supabase browser client for use in
 * Client Components (`"use client"`).
 *
 * Uses `@supabase/ssr` so auth sessions stay synchronized via cookies with
 * Next.js App Router Server Components.
 */
export function createClient(): TypedSupabaseClient {
  const { url, anonKey } = getSupabaseEnv();
  return createBrowserClient<Database>(url, anonKey);
}

