import type { EmailOtpType, Session, User } from "@supabase/supabase-js";
import {
  fail,
  ok,
  resolveClient,
  type ServiceResult,
  type TypedSupabaseClient,
} from "@/lib/supabase";
import type { AppRole } from "@/types/database.types";

export interface SignUpPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  university?: string;
  faculty?: string;
  emailRedirectTo?: string;
}

export interface SignInPayload {
  email: string;
  password: string;
}

export interface AuthSessionData {
  user: User | null;
  session: Session | null;
}

export interface MyAccessContext {
  role: AppRole | null;
  isMember: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  committeeId: string | null;
  memberId: string | null;
}

/**
 * Registers a new user account via Supabase Auth.
 * Metadata (`full_name`, `university`, `faculty`) is read automatically by the
 * `handle_new_user` database trigger to populate `public.profiles` with role `'user'`.
 *
 * @access Public
 * @param payload - Registration credentials and profile metadata.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Newly created Auth user and session (session may be null if email confirmation is enabled).
 */
export async function signUp(
  payload: SignUpPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<AuthSessionData>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      emailRedirectTo: payload.emailRedirectTo,
      data: {
        full_name: payload.fullName.trim(),
        phone: payload.phone?.trim() || undefined,
        university: payload.university?.trim() || undefined,
        faculty: payload.faculty?.trim() || undefined,
      },
    },
  });

  if (error) {
    return fail(error, "Failed to create account.");
  }

  // When email confirmation is enabled, Supabase returns a fake user with an
  // empty `identities` array instead of an error for already-registered emails.
  if (
    data.user &&
    Array.isArray(data.user.identities) &&
    data.user.identities.length === 0
  ) {
    return fail(
      {
        code: "user_already_exists",
        message: "This email is already registered. Please sign in instead.",
      },
      "This email is already registered. Please sign in instead."
    );
  }

  return ok({ user: data.user, session: data.session });
}

/**
 * Signs in an existing user with email and password.
 *
 * @access Public
 * @param payload - User email and password.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Authenticated user and active session.
 */
export async function signIn(
  payload: SignInPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<AuthSessionData>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: payload.email.trim(),
    password: payload.password,
  });

  if (error) {
    return fail(error, "Invalid email or password.");
  }

  return ok({ user: data.user, session: data.session });
}

/**
 * Signs out the current user and clears the local auth session.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on successful sign-out.
 */
export async function signOut(
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase.auth.signOut();

  if (error) {
    return fail(error, "Failed to sign out.");
  }

  return ok(true);
}

/**
 * Sends a password reset email to the specified address.
 *
 * @access Public
 * @param email - Account email address.
 * @param redirectTo - Optional URL the reset link should redirect to (e.g. `/reset-password`).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` if the reset request was accepted.
 */
export async function requestPasswordReset(
  email: string,
  redirectTo?: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });

  if (error) {
    return fail(error, "Failed to send password reset email.");
  }

  return ok(true);
}

/**
 * Resends the account confirmation email for an unverified signup.
 *
 * @access Public
 * @param email - Email address used during sign-up.
 * @param emailRedirectTo - Optional redirect URL (e.g. `${origin}/auth/confirm?next=/`).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` if the resend request succeeded.
 */
export async function resendConfirmationEmail(
  email: string,
  emailRedirectTo?: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: email.trim(),
    options: emailRedirectTo ? { emailRedirectTo } : undefined,
  });

  if (error) {
    return fail(error, "Failed to resend confirmation email.");
  }

  return ok(true);
}

/**
 * Exchanges a PKCE auth `?code=` query parameter (from signup confirmation or
 * password recovery emails) for an active Supabase session.
 *
 * @access Public (one-time PKCE auth code)
 * @param code - Authorization code from the redirect URL.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Activated user and session.
 */
export async function exchangeAuthCode(
  code: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<AuthSessionData>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return fail(error, "Confirmation link is invalid or has expired.");
  }

  return ok({ user: data.user, session: data.session });
}

/**
 * Verifies an email `token_hash` link (signup confirmation, recovery, magic link,
 * or email change). Works across different devices and browsers.
 *
 * @access Public (one-time email token hash)
 * @param tokenHash - The `token_hash` query parameter from the Supabase email link.
 * @param type - Supabase `EmailOtpType` (`signup | email | recovery | invite | magiclink | email_change`).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Verified user and session.
 */
export async function verifyEmailToken(
  tokenHash: string,
  type: EmailOtpType,
  client?: TypedSupabaseClient
): Promise<ServiceResult<AuthSessionData>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type,
  });

  if (error) {
    return fail(error, "Verification link is invalid or has expired.");
  }

  return ok({ user: data.user, session: data.session });
}

/**
 * Updates the signed-in user's password (including after opening a password-recovery link).
 *
 * @access Authenticated
 * @param newPassword - New password string.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated Supabase Auth user.
 */
export async function updatePassword(
  newPassword: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<User>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error || !data.user) {
    return fail(error, "Failed to update password.");
  }

  return ok(data.user);
}

/**
 * Fetches the verified currently authenticated user from Supabase Auth.
 *
 * @access Public (returns `null` when signed out)
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Current Auth `User` or `null`.
 */
export async function getCurrentUser(
  client?: TypedSupabaseClient
): Promise<ServiceResult<User | null>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    if (error.name === "AuthSessionMissingError") {
      return ok(null);
    }
    return fail(error, "Failed to fetch current user.");
  }

  return ok(data.user ?? null);
}

/**
 * Reads the current client session (including JWT access token if present).
 * Prefer `getCurrentUser()` for security-critical checks on the server.
 *
 * @access Public (returns `null` when signed out)
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Current Auth `Session` or `null`.
 */
export async function getCurrentSession(
  client?: TypedSupabaseClient
): Promise<ServiceResult<Session | null>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    return fail(error, "Failed to read current session.");
  }

  return ok(data.session ?? null);
}

/**
 * Calls the `get_my_role()` RPC to retrieve the signed-in user's application role.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns User's `AppRole` (`user | member | hr | admin | super_admin`).
 */
export async function getMyRole(
  client?: TypedSupabaseClient
): Promise<ServiceResult<AppRole | null>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.rpc("get_my_role");

  if (error) {
    return fail(error, "Failed to fetch user role.");
  }

  return ok(data ?? null);
}

/**
 * Calls `is_member()` RPC to check whether the user has at least the `member` role.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` for `member`, `hr`, `admin`, and `super_admin`.
 */
export async function checkIsMember(
  client?: TypedSupabaseClient
): Promise<ServiceResult<boolean>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.rpc("is_member");

  if (error) {
    return fail(error, "Failed to check member access.");
  }

  return ok(Boolean(data));
}

/**
 * Calls `is_staff()` RPC to check whether the user is HR, Admin, or Super Admin.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` for `hr`, `admin`, and `super_admin`.
 */
export async function checkIsStaff(
  client?: TypedSupabaseClient
): Promise<ServiceResult<boolean>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.rpc("is_staff");

  if (error) {
    return fail(error, "Failed to check staff access.");
  }

  return ok(Boolean(data));
}

/**
 * Calls `is_admin()` RPC to check whether the user is Admin or Super Admin.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` for `admin` and `super_admin`.
 */
export async function checkIsAdmin(
  client?: TypedSupabaseClient
): Promise<ServiceResult<boolean>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.rpc("is_admin");

  if (error) {
    return fail(error, "Failed to check admin access.");
  }

  return ok(Boolean(data));
}

/**
 * Calls `is_super_admin()` RPC to check whether the user is a Super Admin.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` only for `super_admin`.
 */
export async function checkIsSuperAdmin(
  client?: TypedSupabaseClient
): Promise<ServiceResult<boolean>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.rpc("is_super_admin");

  if (error) {
    return fail(error, "Failed to check super admin access.");
  }

  return ok(Boolean(data));
}

/**
 * Calls `my_committee_id()` RPC to get the signed-in user's assigned committee UUID.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Committee UUID or `null` if unassigned.
 */
export async function getMyCommitteeId(
  client?: TypedSupabaseClient
): Promise<ServiceResult<string | null>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.rpc("my_committee_id");

  if (error) {
    return fail(error, "Failed to fetch committee ID.");
  }

  return ok(data ?? null);
}

/**
 * Calls `my_member_id()` RPC to get the signed-in user's linked `members.id` UUID.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Member UUID or `null` if the user does not have a member record.
 */
export async function getMyMemberId(
  client?: TypedSupabaseClient
): Promise<ServiceResult<string | null>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.rpc("my_member_id");

  if (error) {
    return fail(error, "Failed to fetch member ID.");
  }

  return ok(data ?? null);
}

/**
 * Fetches the signed-in user's role, capability flags, committee ID, and member ID
 * in one convenient call for gating navigation menus and dashboard views.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Aggregated role and capability flags (`MyAccessContext`).
 */
export async function getMyAccessContext(
  client?: TypedSupabaseClient
): Promise<ServiceResult<MyAccessContext>> {
  const supabase = resolveClient(client);
  const [roleRes, committeeRes, memberRes] = await Promise.all([
    supabase.rpc("get_my_role"),
    supabase.rpc("my_committee_id"),
    supabase.rpc("my_member_id"),
  ]);

  if (roleRes.error) {
    return fail(roleRes.error, "Failed to load user access context.");
  }
  if (committeeRes.error) {
    return fail(committeeRes.error, "Failed to load committee context.");
  }
  if (memberRes.error) {
    return fail(memberRes.error, "Failed to load member context.");
  }

  const role = roleRes.data ?? null;
  const isSuperAdmin = role === "super_admin";
  const isAdmin = role === "admin" || isSuperAdmin;
  const isStaff = role === "hr" || isAdmin;
  const isMember = role === "member" || isStaff;

  return ok({
    role,
    isMember,
    isStaff,
    isAdmin,
    isSuperAdmin,
    committeeId: committeeRes.data ?? null,
    memberId: memberRes.data ?? null,
  });
}

