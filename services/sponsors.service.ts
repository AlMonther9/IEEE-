import {
  fail,
  ok,
  resolveClient,
  type ServiceResult,
  type TypedSupabaseClient,
} from "@/lib/supabase";
import type {
  Partner,
  Profile,
  Sponsor,
  SponsorApplication,
  SponsorApplicationStatus,
  SponsorTier,
  TablesInsert,
  TablesUpdate,
} from "@/types/database.types";

export type CreateSponsorPayload = Omit<
  TablesInsert<"sponsors">,
  "id" | "created_at"
>;
export type UpdateSponsorPayload = Omit<
  TablesUpdate<"sponsors">,
  "id" | "created_at"
>;

export type CreatePartnerPayload = Omit<
  TablesInsert<"partners">,
  "id" | "created_at"
>;
export type UpdatePartnerPayload = Omit<
  TablesUpdate<"partners">,
  "id" | "created_at"
>;

/**
 * Columns permitted by column-level INSERT grants on `public.sponsor_applications`.
 * `id` may be client-generated (UUID v4) so logo & brand guideline paths match
 * `{id}/logo.(png|svg)` and `{id}/brand-guidelines.pdf`.
 */
export interface SubmitSponsorApplicationPayload {
  id: string;
  company_name: string;
  headquarters_address: string;
  company_description: string;
  sponsorship_offer: string;
  expected_benefits: string;
  contact_email: string;
  contact_phone: string;
  logo_path: string;
  brand_guidelines_path?: string | null;
}

/**
 * Columns permitted by column-level UPDATE grants on `public.sponsor_applications`.
 * `reviewed_by` and `updated_at` are stamped automatically by `stamp_sponsor_application`.
 */
export interface ReviewSponsorApplicationPayload {
  status?: SponsorApplicationStatus;
  staff_notes?: string | null;
}

export interface SponsorApplicationWithReviewer extends SponsorApplication {
  reviewer: Pick<Profile, "id" | "full_name" | "email"> | null;
}

/**
 * Fetches active sponsors ordered by `sort_order`, optionally filtered by sponsorship tier.
 *
 * @access Public
 * @param tier - Optional tier filter (`platinum | gold | silver`).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of active `Sponsor` records.
 */
export async function getActiveSponsors(
  tier?: SponsorTier,
  client?: TypedSupabaseClient
): Promise<ServiceResult<Sponsor[]>> {
  const supabase = resolveClient(client);
  let query = supabase
    .from("sponsors")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (tier) {
    query = query.eq("tier", tier);
  }

  const { data, error } = await query;

  if (error) {
    return fail(error, "Failed to load sponsors.");
  }

  return ok(data ?? []);
}

/**
 * Lists all sponsors (active and inactive) for admin management.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `Sponsor`.
 */
export async function getAllSponsors(
  client?: TypedSupabaseClient
): Promise<ServiceResult<Sponsor[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("sponsors")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    return fail(error, "Failed to load all sponsors.");
  }

  return ok(data ?? []);
}

/**
 * Creates a new sponsor entry.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param payload - Sponsor details (`name`, `logo_url`, `tier` required).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `Sponsor`.
 */
export async function createSponsor(
  payload: CreateSponsorPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<Sponsor>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("sponsors")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to create sponsor.");
  }

  return ok(data);
}

/**
 * Updates an existing sponsor entry.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param sponsorId - Sponsor UUID.
 * @param updates - Fields to update.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `Sponsor`.
 */
export async function updateSponsor(
  sponsorId: string,
  updates: UpdateSponsorPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<Sponsor>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("sponsors")
    .update(updates)
    .eq("id", sponsorId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update sponsor.");
  }

  return ok(data);
}

/**
 * Deletes a sponsor entry.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param sponsorId - Sponsor UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteSponsor(
  sponsorId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase.from("sponsors").delete().eq("id", sponsorId);

  if (error) {
    return fail(error, "Failed to delete sponsor.");
  }

  return ok(true);
}

/**
 * Fetches active community/academic partners ordered by `sort_order`.
 *
 * @access Public
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of active `Partner` records.
 */
export async function getActivePartners(
  client?: TypedSupabaseClient
): Promise<ServiceResult<Partner[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("partners")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    return fail(error, "Failed to load partners.");
  }

  return ok(data ?? []);
}

/**
 * Lists all partners (active and inactive) for admin management.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `Partner`.
 */
export async function getAllPartners(
  client?: TypedSupabaseClient
): Promise<ServiceResult<Partner[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("partners")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    return fail(error, "Failed to load all partners.");
  }

  return ok(data ?? []);
}

/**
 * Creates a new partner entry.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param payload - Partner details (`name`, `logo_url` required).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `Partner`.
 */
export async function createPartner(
  payload: CreatePartnerPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<Partner>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("partners")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to create partner.");
  }

  return ok(data);
}

/**
 * Updates an existing partner entry.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param partnerId - Partner UUID.
 * @param updates - Fields to update.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `Partner`.
 */
export async function updatePartner(
  partnerId: string,
  updates: UpdatePartnerPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<Partner>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("partners")
    .update(updates)
    .eq("id", partnerId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update partner.");
  }

  return ok(data);
}

/**
 * Deletes a partner entry.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param partnerId - Partner UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deletePartner(
  partnerId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase.from("partners").delete().eq("id", partnerId);

  if (error) {
    return fail(error, "Failed to delete partner.");
  }

  return ok(true);
}

/**
 * Submits a public "Become a Sponsor" application.
 * Respects column-level INSERT grants and omits `.select()` because non-admin callers
 * do not have SELECT permission on `sponsor_applications`.
 * Automatically triggers an in-app notification to all Admins and Super Admins.
 *
 * @access Public (`anon` and `authenticated`)
 * @param payload - Application details and uploaded storage paths matching `{id}/logo.(png|svg)`.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `{ id, submitted: true }` confirmation.
 */
export async function submitSponsorApplication(
  payload: SubmitSponsorApplicationPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<{ id: string; submitted: true }>> {
  const supabase = resolveClient(client);
  const { error } = await supabase.from("sponsor_applications").insert({
    id: payload.id,
    company_name: payload.company_name.trim(),
    headquarters_address: payload.headquarters_address.trim(),
    company_description: payload.company_description.trim(),
    sponsorship_offer: payload.sponsorship_offer.trim(),
    expected_benefits: payload.expected_benefits.trim(),
    contact_email: payload.contact_email.trim(),
    contact_phone: payload.contact_phone.trim(),
    logo_path: payload.logo_path,
    brand_guidelines_path: payload.brand_guidelines_path ?? null,
  });

  if (error) {
    return fail(error, "Failed to submit sponsor application.");
  }

  return ok({ id: payload.id, submitted: true });
}

/**
 * Lists sponsor applications for admin review, optionally filtered by status.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param status - Optional status filter (`new | in_review | accepted | rejected`).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `SponsorApplicationWithReviewer` ordered newest first.
 */
export async function getSponsorApplications(
  status?: SponsorApplicationStatus,
  client?: TypedSupabaseClient
): Promise<ServiceResult<SponsorApplicationWithReviewer[]>> {
  const supabase = resolveClient(client);
  let query = supabase
    .from("sponsor_applications")
    .select(
      "*, reviewer:profiles!sponsor_applications_reviewed_by_fkey(id, full_name, email)"
    )
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    return fail(error, "Failed to load sponsor applications.");
  }

  return ok((data ?? []) as SponsorApplicationWithReviewer[]);
}

/**
 * Fetches a single sponsor application by UUID with reviewer details.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param applicationId - Sponsor application UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `SponsorApplicationWithReviewer`.
 */
export async function getSponsorApplicationById(
  applicationId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<SponsorApplicationWithReviewer>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("sponsor_applications")
    .select(
      "*, reviewer:profiles!sponsor_applications_reviewed_by_fkey(id, full_name, email)"
    )
    .eq("id", applicationId)
    .single();

  if (error) {
    return fail(error, "Failed to load sponsor application.");
  }

  return ok(data as SponsorApplicationWithReviewer);
}

/**
 * Updates a sponsor application's review status and/or internal staff notes.
 * Only sends granted columns (`status`, `staff_notes`); `reviewed_by` and `updated_at`
 * are stamped automatically by the `stamp_sponsor_application` database trigger.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param applicationId - Sponsor application UUID.
 * @param updates - Allowed review fields (`status`, `staff_notes`).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `SponsorApplication`.
 */
export async function reviewSponsorApplication(
  applicationId: string,
  updates: ReviewSponsorApplicationPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<SponsorApplication>> {
  const supabase = resolveClient(client);
  const safePayload: ReviewSponsorApplicationPayload = {};
  if (updates.status !== undefined) safePayload.status = updates.status;
  if (updates.staff_notes !== undefined) {
    safePayload.staff_notes = updates.staff_notes;
  }

  const { data, error } = await supabase
    .from("sponsor_applications")
    .update(safePayload)
    .eq("id", applicationId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update sponsor application.");
  }

  return ok(data);
}

/**
 * Deletes a sponsor application record.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param applicationId - Sponsor application UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteSponsorApplication(
  applicationId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase
    .from("sponsor_applications")
    .delete()
    .eq("id", applicationId);

  if (error) {
    return fail(error, "Failed to delete sponsor application.");
  }

  return ok(true);
}

