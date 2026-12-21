"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "swagger-ui-react/swagger-ui.css";
import { getCurrentSession } from "@/services/auth.service";

interface SwaggerSpec {
  servers?: Array<{ url: string; description?: string }>;
  [key: string]: unknown;
}

interface SwaggerSystem {
  preauthorizeApiKey?: (authDefinitionKey: string, apiKeyValue: string) => void;
}

export default function SwaggerDocsClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const supabaseAnonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
    ""
  ).trim();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const swaggerSystemRef = useRef<SwaggerSystem | null>(null);

  const [spec, setSpec] = useState<SwaggerSpec | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [authStatus, setAuthStatus] = useState<string>(
    supabaseAnonKey
      ? "Anon key ready — click Authorize or send public requests directly."
      : "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local to test live."
  );

  useEffect(() => {
    let active = true;

    async function loadSpec() {
      try {
        const res = await fetch("/openapi.json", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`Failed to fetch /openapi.json (${res.status})`);
        }
        const json = (await res.json()) as SwaggerSpec;
        if (!active) return;

        if (supabaseUrl) {
          json.servers = [
            {
              url: supabaseUrl.replace(/\/+$/, ""),
              description: "Configured NEXT_PUBLIC_SUPABASE_URL",
            },
          ];
        }

        setSpec(json);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Failed to load OpenAPI spec."
        );
      }
    }

    loadSpec();
    return () => {
      active = false;
    };
  }, [supabaseUrl]);

  const handleComplete = useCallback(
    (system: SwaggerSystem) => {
      swaggerSystemRef.current = system;
      if (supabaseAnonKey && system?.preauthorizeApiKey) {
        system.preauthorizeApiKey("ApiKeyAuth", supabaseAnonKey);
      }
    },
    [supabaseAnonKey]
  );

  /**
   * Mount `swagger-ui-react` inside a dedicated non-StrictMode React root.
   * `swagger-ui-react` still uses legacy `UNSAFE_componentWillReceiveProps` in
   * internal class components (e.g. `ParameterRow`), which triggers React 19
   * StrictMode console errors in Next.js dev overlay if mounted inside the main
   * StrictMode tree. Isolating its root keeps StrictMode enabled for the rest
   * of the app with zero console errors.
   */
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !spec) return;

    let cancelled = false;
    let host: HTMLDivElement | null = null;
    let root: ReturnType<typeof createRoot> | null = null;

    async function mountSwagger() {
      const { default: SwaggerUI } = await import("swagger-ui-react");
      if (cancelled || !container) return;

      host = document.createElement("div");
      container.appendChild(host);
      root = createRoot(host);

      root.render(
        <SwaggerUI
          spec={spec ?? undefined}
          docExpansion="list"
          defaultModelsExpandDepth={0}
          persistAuthorization
          onComplete={handleComplete}
          requestInterceptor={(req) => {
            req.headers = req.headers ?? {};
            if (supabaseAnonKey && !req.headers["apikey"]) {
              req.headers["apikey"] = supabaseAnonKey;
            }
            return req;
          }}
        />
      );

      setIsMounted(true);
    }

    mountSwagger();

    return () => {
      cancelled = true;
      swaggerSystemRef.current = null;
      const rootToUnmount = root;
      const hostToRemove = host;
      if (hostToRemove) {
        hostToRemove.style.display = "none";
      }
      if (rootToUnmount) {
        setTimeout(() => {
          rootToUnmount.unmount();
          hostToRemove?.remove();
        }, 0);
      }
    };
  }, [spec, handleComplete, supabaseAnonKey]);

  const handleApplyAnonKey = () => {
    if (!supabaseAnonKey) {
      setAuthStatus("NEXT_PUBLIC_SUPABASE_ANON_KEY is not set in .env.local.");
      return;
    }
    swaggerSystemRef.current?.preauthorizeApiKey?.(
      "ApiKeyAuth",
      supabaseAnonKey
    );
    setAuthStatus("Applied NEXT_PUBLIC_SUPABASE_ANON_KEY to apikey header.");
  };

  const handleLoadSessionJwt = async () => {
    if (!supabaseUrl || !supabaseAnonKey) {
      setAuthStatus("Configure .env.local first before loading a session JWT.");
      return;
    }

    const { data, error } = await getCurrentSession();
    if (error) {
      setAuthStatus(`Could not read session: ${error.message}`);
      return;
    }

    if (!data?.access_token) {
      setAuthStatus(
        "No signed-in session found. Sign in via /login first, then click Load Session JWT."
      );
      return;
    }

    swaggerSystemRef.current?.preauthorizeApiKey?.(
      "ApiKeyAuth",
      supabaseAnonKey
    );
    swaggerSystemRef.current?.preauthorizeApiKey?.(
      "BearerAuth",
      data.access_token
    );
    setAuthStatus(
      `Loaded active JWT for ${data.user.email ?? data.user.id} into BearerAuth.`
    );
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 rounded-2xl border border-white/15 bg-slate-900/80 p-5 text-white shadow-lg backdrop-blur">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-block rounded-full bg-amber-400/20 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-amber-300">
              Development Only
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">
              IEEE SVU SB — Live Supabase API Explorer
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Target:{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-sky-300">
                {supabaseUrl || "NEXT_PUBLIC_SUPABASE_URL not configured"}
              </code>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleApplyAnonKey}
              className="cursor-pointer rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              Pre-fill Anon Key
            </button>
            <button
              type="button"
              onClick={handleLoadSessionJwt}
              className="cursor-pointer rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
            >
              Load Active Session JWT
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-300">{authStatus}</p>
      </div>

      <div className="overflow-hidden rounded-2xl bg-white p-2 text-slate-900 shadow-2xl sm:p-4">
        {loadError ? (
          <div className="p-6 text-sm text-red-600">{loadError}</div>
        ) : (
          <>
            {(!spec || !isMounted) && (
              <div className="p-8 text-center text-sm text-slate-600">
                Loading interactive API documentation...
              </div>
            )}
            <div ref={containerRef} />
          </>
        )}
      </div>
    </section>
  );
}
