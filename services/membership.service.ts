import {
  fail,
  ok,
  requireAuthUserId,
  resolveClient,
  type ServiceResult,
  type TypedSupabaseClient,
} from "@/lib/supabase";
import type {
  ApplicationStatus,
  Committee,
  Member,
  MembershipApplication,
  MemberStatus,
  Profile,
  TablesInsert,
  TablesUpdate,
} from "@/types/database.types";

export interface SubmitApplicationPayload {
  committee_id: string;
  cv_url?: string | null;
  application_data?: Record<string, unknown> | null;
}

/**
 * Columns permitted by column-level UPDATE grants on `membership_applications`.
 * `reviewed_by` and `updated_at` are stamped automatically by database triggers.
 */
export interface ReviewApplicationPayload {
  committee_id?: string;
  status?: ApplicationStatus;
  interview_at?: string | null;
  interview_link?: string | null;
  interview_note?: string | null;
}

export interface ApplicationFilters {
  status?: ApplicationStatus;
  committeeId?: string;
}

export interface MyApplicationItem extends MembershipApplication {
  committees: Pick<Committee, "id" | "name" | "accepting_members"> | null;
}

export interface ApplicationWithDetails extends MembershipApplication {
  committees: Pick<Committee, "id" | "name"> | null;
  applicant: Pick<
    Profile,
    "id" | "full_name" | "email" | "phone" | "university" | "faculty" | "avatar_url"
  > | null;
  reviewer: Pick<Profile, "id" | "full_name" | "email"> | null;
}

export interface MemberFilters {
  status?: MemberStatus;
  committeeId?: string;
  search?: string;
}

export interface MemberWithCommittee extends Member {
  committees: Pick<Committee, "id" | "name"> | null;
}

export type CreateMemberPayload = Omit<
  TablesInsert<"members">,
  "id" | "created_at" | "updated_at"
>;

export type UpdateMemberPayload = Omit<
  TablesUpdate<"members">,
  "id" | "created_at" | "updated_at"
>;

/**
 * Submits a new membership application for the signed-in user.
 * RLS enforces that the user is not already a member (`NOT is_member()`) and the
 * chosen committee has `accepting_members = true`. Inserts only granted columns.
 *
 * @access Authenticated (`user` role — non-members only)
 * @param payload - Target committee ID and optional CV storage path/URL.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `MembershipApplication`.
 */
export async function submitMembershipApplication(
  payload: SubmitApplicationPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<MembershipApplication>> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  const baseRow = {
    user_id: authRes.data,
    committee_id: payload.committee_id,
    cv_url: payload.cv_url ?? null,
    status: "pending_interview" as const,
  };

  let { data, error } = await supabase
    .from("membership_applications")
    .insert(
      payload.application_data
        ? ({
            ...baseRow,
            application_data: payload.application_data,
          } as typeof baseRow)
        : baseRow
    )
    .select()
    .single();

  // Graceful fallback if `application_data` migration has not been applied yet.
  if (
    error &&
    payload.application_data &&
    /application_data|column .* does not exist|permission denied/i.test(
      error.message
    )
  ) {
    const fallbackRes = await supabase
      .from("membership_applications")
      .insert(baseRow)
      .select()
      .single();
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error || !data) {
    return fail(error, "Failed to submit membership application.");
  }

  return ok(data);
}

/**
 * Lists the signed-in user's own membership applications with committee details.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `MyApplicationItem`.
 */
export async function getMyApplications(
  client?: TypedSupabaseClient
): Promise<ServiceResult<MyApplicationItem[]>> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  const { data, error } = await supabase
    .from("membership_applications")
    .select("*, committees(id, name, accepting_members)")
    .eq("user_id", authRes.data)
    .order("created_at", { ascending: false });

  if (error) {
    return fail(error, "Failed to load your applications.");
  }

  return ok((data ?? []) as MyApplicationItem[]);
}

/**
 * Lists all membership applications with applicant, reviewer, and committee details.
 * Uses explicit FK hints to disambiguate duplicate foreign keys to `profiles`.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param filters - Optional `status` and `committeeId` filters.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `ApplicationWithDetails`.
 */
export async function getAllApplications(
  filters: ApplicationFilters = {},
  client?: TypedSupabaseClient
): Promise<ServiceResult<ApplicationWithDetails[]>> {
  const supabase = resolveClient(client);
  let query = supabase
    .from("membership_applications")
    .select(
      "*, committees(id, name), applicant:profiles!fk_applications_user(id, full_name, email, phone, university, faculty, avatar_url), reviewer:profiles!fk_applications_reviewer(id, full_name, email)"
    )
    .order("created_at", { ascending: false });

  if (filters.status) {
    query = query.eq("status", filters.status);
  }
  if (filters.committeeId) {
    query = query.eq("committee_id", filters.committeeId);
  }

  const { data, error } = await query;

  if (error) {
    return fail(error, "Failed to load membership applications.");
  }

  return ok((data ?? []) as unknown as ApplicationWithDetails[]);
}

/**
 * Updates an application's interview details or review decision.
 * Setting `status: "active_member"` automatically upserts the applicant into `members`,
 * promotes their profile role to `'member'`, and pushes a welcome notification via DB triggers.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param applicationId - Application UUID.
 * @param updates - Allowed review/interview fields.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `MembershipApplication`.
 */
export async function reviewApplication(
  applicationId: string,
  updates: ReviewApplicationPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<MembershipApplication>> {
  const supabase = resolveClient(client);

  const safePayload: ReviewApplicationPayload = {};
  if (updates.committee_id !== undefined) safePayload.committee_id = updates.committee_id;
  if (updates.status !== undefined) safePayload.status = updates.status;
  if (updates.interview_at !== undefined) safePayload.interview_at = updates.interview_at;
  if (updates.interview_link !== undefined) safePayload.interview_link = updates.interview_link;
  if (updates.interview_note !== undefined) safePayload.interview_note = updates.interview_note;

  const { data, error } = await supabase
    .from("membership_applications")
    .update(safePayload)
    .eq("id", applicationId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update application.");
  }

  return ok(data);
}

/**
 * Deletes a membership application record.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param applicationId - Application UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteApplication(
  applicationId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase
    .from("membership_applications")
    .delete()
    .eq("id", applicationId);

  if (error) {
    return fail(error, "Failed to delete application.");
  }

  return ok(true);
}

/**
 * Fetches the signed-in user's own IEEE branch member record (if they are a member).
 *
 * @access Authenticated (own member record)
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `MemberWithCommittee` or `null` if the user has no member record.
 */
export async function getMyMemberRecord(
  client?: TypedSupabaseClient
): Promise<ServiceResult<MemberWithCommittee | null>> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  const { data, error } = await supabase
    .from("members")
    .select("*, committees!fk_members_committee(id, name)")
    .eq("profile_link", authRes.data)
    .maybeSingle();

  if (error) {
    return fail(error, "Failed to load your member record.");
  }

  return ok((data as unknown as MemberWithCommittee) ?? null);
}

/**
 * Lists branch members with optional status, committee, and search filters.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param filters - Optional filter criteria.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `MemberWithCommittee`.
 */
export async function getMembers(
  filters: MemberFilters = {},
  client?: TypedSupabaseClient
): Promise<ServiceResult<MemberWithCommittee[]>> {
  const supabase = resolveClient(client);
  let query = supabase
    .from("members")
    .select("*, committees!fk_members_committee(id, name)")
    .order("created_at", { ascending: false });

  if (filters.status) {
    query = query.eq("status", filters.status);
  }
  if (filters.committeeId) {
    query = query.eq("committee_id", filters.committeeId);
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim();
    query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,role_title.ilike.%${q}%`);
  }

  const { data, error } = await query;

  if (error) {
    return fail(error, "Failed to load members.");
  }

  return ok((data ?? []) as unknown as MemberWithCommittee[]);
}

/**
 * Creates a member record directly in the branch directory.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param payload - Member fields (`full_name`, `email` required).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `Member`.
 */
export async function createMember(
  payload: CreateMemberPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<Member>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("members")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to create member.");
  }

  return ok(data);
}

/**
 * Updates an existing member record.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param memberId - Member UUID.
 * @param updates - Fields to update.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `Member`.
 */
export async function updateMember(
  memberId: string,
  updates: UpdateMemberPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<Member>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("members")
    .update(updates)
    .eq("id", memberId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update member.");
  }

  return ok(data);
}

/**
 * Deletes a member record from the directory.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param memberId - Member UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteMember(
  memberId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase.from("members").delete().eq("id", memberId);

  if (error) {
    return fail(error, "Failed to delete member.");
  }

  return ok(true);
}

