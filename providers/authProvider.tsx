"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import {
  createClient,
  fail,
  type ServiceResult,
  type TypedSupabaseClient,
} from "@/lib/supabase";
import {
  getCurrentUser,
  getMyAccessContext,
  signOut as signOutService,
  type MyAccessContext,
} from "@/services/auth.service";

export interface AuthContextValue {
  user: User | null;
  access: MyAccessContext | null;
  isLoading: boolean;
  signOut: () => Promise<ServiceResult<true>>;
  refreshAuth: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function clearSignedOutState(
  setUser: (user: User | null) => void,
  setAccess: (access: MyAccessContext | null) => void,
  setIsLoading: (isLoading: boolean) => void
): void {
  setUser(null);
  setAccess(null);
  setIsLoading(false);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [access, setAccess] = useState<MyAccessContext | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clientRef = useRef<TypedSupabaseClient | null>(null);
  const mountedRef = useRef(false);
  const sequenceRef = useRef(0);
  const userIdRef = useRef<string | null>(null);
  const accessUserIdRef = useRef<string | null>(null);
  const refreshPromiseRef = useRef<Promise<void> | null>(null);
  const timerIdsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const ensureClient = useCallback((): TypedSupabaseClient => {
    if (!clientRef.current) {
      clientRef.current = createClient();
    }
    return clientRef.current;
  }, []);

  const clearTimers = useCallback((): void => {
    timerIdsRef.current.forEach((timerId) => clearTimeout(timerId));
    timerIdsRef.current.clear();
  }, []);

  const invalidatePendingWork = useCallback((): void => {
    sequenceRef.current += 1;
    clearTimers();
  }, [clearTimers]);

  /**
   * Re-verifies the user (via `getCurrentUser`) and, only for an authenticated
   * user, reloads the access context. Results are applied only when this run
   * is still the latest sequence, the component is mounted, and (when an
   * expected user id is supplied) the verified user is that same account, so
   * a previous user's permissions can never be restored after sign-out or
   * account switching.
   */
  const syncAuth = useCallback(
    async (
      expectedUserId?: string | null,
      options?: { skipAccessIfAlreadyLoaded?: boolean }
    ): Promise<void> => {
      const sequence = ++sequenceRef.current;

      const isCurrent = (): boolean =>
        mountedRef.current && sequenceRef.current === sequence;

      let verifiedUser: User | null = null;
      try {
        const client = ensureClient();

        const userResult = await getCurrentUser(client);
        if (!isCurrent()) {
          return;
        }

        if (userResult.error || !userResult.data) {
          userIdRef.current = null;
          accessUserIdRef.current = null;
          clearSignedOutState(setUser, setAccess, setIsLoading);
          return;
        }

        verifiedUser = userResult.data;

        if (expectedUserId && verifiedUser.id !== expectedUserId) {
          return;
        }

        const isSameUser = userIdRef.current === verifiedUser.id;
        userIdRef.current = verifiedUser.id;
        setUser(verifiedUser);

        if (
          options?.skipAccessIfAlreadyLoaded &&
          isSameUser &&
          accessUserIdRef.current === verifiedUser.id
        ) {
          setIsLoading(false);
          return;
        }

        const accessResult = await getMyAccessContext(client);
        if (!isCurrent()) {
          return;
        }

        // Re-check identity after the await: the signed-in account may have
        // changed while the access context was in flight.
        if (userIdRef.current !== verifiedUser.id) {
          return;
        }

        if (accessResult.error) {
          // Never retain stale permissions or grant elevated access when the
          // access context cannot be loaded for the verified user.
          accessUserIdRef.current = null;
          setAccess(null);
          setIsLoading(false);
          return;
        }

        accessUserIdRef.current = verifiedUser.id;
        setAccess(accessResult.data);
        setIsLoading(false);
      } catch (error) {
        if (!isCurrent()) {
          return;
        }
        console.error("Failed to initialize authentication state.", error);
        if (verifiedUser && userIdRef.current === verifiedUser.id) {
          // Verification already succeeded for this user; a later failure
          // (e.g. the access-context fetch threw) must clear permissions
          // without treating the verified user as signed out.
          accessUserIdRef.current = null;
          setAccess(null);
          setIsLoading(false);
          return;
        }
        userIdRef.current = null;
        accessUserIdRef.current = null;
        clearSignedOutState(setUser, setAccess, setIsLoading);
      }
    },
    [ensureClient]
  );

  const refreshAuth = useCallback((): Promise<void> => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    const promise = syncAuth().finally(() => {
      if (refreshPromiseRef.current === promise) {
        refreshPromiseRef.current = null;
      }
    });
    refreshPromiseRef.current = promise;
    return promise;
  }, [syncAuth]);

  const signOut = useCallback(async (): Promise<ServiceResult<true>> => {
    let client: TypedSupabaseClient;
    try {
      client = ensureClient();
    } catch (error) {
      return fail(error, "Failed to sign out.");
    }

    // Invalidate any in-flight sync/timer so a stale response cannot restore
    // this user's state once sign-out has begun.
    invalidatePendingWork();
    refreshPromiseRef.current = null;

    let result: ServiceResult<true>;
    try {
      result = await signOutService(client);
    } catch (error) {
      // Thrown exceptions are failures too: report them truthfully and
      // re-verify state instead of leaving unverified local auth state.
      if (mountedRef.current) {
        void syncAuth();
      }
      return fail(error, "Failed to sign out.");
    }

    if (result.error) {
      // Report the failure truthfully and re-verify state instead of
      // silently clearing (or keeping unverified) local auth state.
      if (mountedRef.current) {
        void syncAuth();
      }
      return result;
    }

    if (mountedRef.current) {
      sequenceRef.current += 1;
      clearTimers();
      userIdRef.current = null;
      accessUserIdRef.current = null;
      clearSignedOutState(setUser, setAccess, setIsLoading);
    }

    return result;
  }, [clearTimers, ensureClient, invalidatePendingWork, syncAuth]);

  useEffect(() => {
    mountedRef.current = true;

    let supabase: TypedSupabaseClient;
    try {
      // Browser client is created only here (client-side effect), never
      // during server rendering.
      supabase = ensureClient();
    } catch {
      // Creation failed (e.g. missing env); let the async sync path surface
      // the error and settle loading state instead of setting state here.
      void syncAuth();
      return () => {
        mountedRef.current = false;
        sequenceRef.current += 1;
        clearTimers();
      };
    }

    const syncFromSession = (event: AuthChangeEvent, session: Session | null) => {
      // This callback must stay synchronous: no `await` and no async Supabase
      // calls here, otherwise auth can deadlock on the Supabase auth lock.
      // Only synchronous local state updates happen inline; all async work is
      // deferred outside the callback below.
      if (!mountedRef.current) {
        return;
      }

      if (event === "PASSWORD_RECOVERY" && typeof window !== "undefined") {
        const isAlreadyOnReset =
          window.location.pathname === "/reset-password" &&
          new URLSearchParams(window.location.search).get("recovery") === "1";
        if (!isAlreadyOnReset) {
          window.location.replace("/reset-password?recovery=1");
          return;
        }
      }

      if (event === "SIGNED_OUT" || !session?.user) {
        invalidatePendingWork();
        refreshPromiseRef.current = null;
        userIdRef.current = null;
        accessUserIdRef.current = null;
        clearSignedOutState(setUser, setAccess, setIsLoading);
        return;
      }

      const sessionUserId = session.user.id;
      // Any auth-state change obsoletes an in-flight refreshAuth(): drop the
      // shared promise and pending work so a later refreshAuth() call cannot
      // reuse the previous account's request before the deferred sync below.
      invalidatePendingWork();
      refreshPromiseRef.current = null;
      const timerId = setTimeout(() => {
        timerIdsRef.current.delete(timerId);
        if (!mountedRef.current) {
          return;
        }
        void syncAuth(sessionUserId, {
          skipAccessIfAlreadyLoaded: event === "TOKEN_REFRESHED",
        });
      }, 0);
      timerIdsRef.current.add(timerId);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(syncFromSession);

    // Initialize from the verified user on mount. The INITIAL_SESSION auth
    // event (with a session) triggers the same guarded sync; without a
    // session it clears state synchronously above.
    void syncAuth();

    return () => {
      mountedRef.current = false;
      sequenceRef.current += 1;
      clearTimers();
      refreshPromiseRef.current = null;
      subscription.unsubscribe();
    };
  }, [clearTimers, ensureClient, invalidatePendingWork, syncAuth]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, access, isLoading, signOut, refreshAuth }),
    [access, isLoading, refreshAuth, signOut, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
