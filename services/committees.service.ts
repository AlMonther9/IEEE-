import {
  fail,
  ok,
  resolveClient,
  type ServiceResult,
  type TypedSupabaseClient,
} from "@/lib/supabase";
import type {
  Committee,
  TablesInsert,
  TablesUpdate,
} from "@/types/database.types";

export interface CommitteeFilters {
  acceptingOnly?: boolean;
}

export type CreateCommitteePayload = Omit<
  TablesInsert<"committees">,
  "id" | "created_at"
>;

export type UpdateCommitteePayload = Omit<
  TablesUpdate<"committees">,
  "id" | "created_at"
>;

/**
 * Lists all committees (optionally filtered to those currently accepting new members).
 *
 * @access Public
 * @param filters - Optional filter `{ acceptingOnly?: boolean }`.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `Committee` rows ordered alphabetically.
 */
export async function getCommittees(
  filters: CommitteeFilters = {},
  client?: TypedSupabaseClient
): Promise<ServiceResult<Committee[]>> {
  const supabase = resolveClient(client);
  let query = supabase
    .from("committees")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (filters.acceptingOnly) {
    query = query.eq("accepting_members", true);
  }

  let { data, error } = await query;

  // Backward-compatible fallback if `sort_order` migration has not been applied yet.
  if (error && /sort_order/i.test(error.message)) {
    let fallbackQuery = supabase
      .from("committees")
      .select("*")
      .order("name", { ascending: true });
    if (filters.acceptingOnly) {
      fallbackQuery = fallbackQuery.eq("accepting_members", true);
    }
    const fallbackRes = await fallbackQuery;
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) {
    return fail(error, "Failed to load committees.");
  }

  return ok(data ?? []);
}

/**
 * Fetches a single committee by UUID.
 *
 * @access Public
 * @param committeeId - Committee UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Matching `Committee`.
 */
export async function getCommitteeById(
  committeeId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<Committee>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("committees")
    .select("*")
    .eq("id", committeeId)
    .single();

  if (error) {
    return fail(error, "Committee not found.");
  }

  return ok(data);
}

/**
 * Creates a new committee.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param payload - Committee details (`name` required).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `Committee`.
 */
export async function createCommittee(
  payload: CreateCommitteePayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<Committee>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("committees")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to create committee.");
  }

  return ok(data);
}

/**
 * Updates an existing committee (e.g., toggling `accepting_members` or assigning `head_member_id`).
 *
 * @access Admin (`admin`, `super_admin`)
 * @param committeeId - Committee UUID.
 * @param updates - Fields to update.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `Committee`.
 */
export async function updateCommittee(
  committeeId: string,
  updates: UpdateCommitteePayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<Committee>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("committees")
    .update(updates)
    .eq("id", committeeId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update committee.");
  }

  return ok(data);
}

/**
 * Deletes a committee.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param committeeId - Committee UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteCommittee(
  committeeId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase
    .from("committees")
    .delete()
    .eq("id", committeeId);

  if (error) {
    return fail(error, "Failed to delete committee.");
  }

  return ok(true);
}

