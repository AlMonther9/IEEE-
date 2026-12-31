import {
  fail,
  ok,
  requireAuthUserId,
  resolveClient,
  type ServiceResult,
  type TypedSupabaseClient,
} from "@/lib/supabase";
import type {
  EventAdminStats,
  EventAttendance,
  EventCategory,
  EventMeetingLink,
  EventRegistration,
  EventRow,
  EventSchedule,
  EventSpeaker,
  EventStatus,
  Profile,
  RegistrationStatus,
  TablesInsert,
  TablesUpdate,
} from "@/types/database.types";

export interface PublicEventFilters {
  category?: EventCategory;
  committeeId?: string;
  upcomingOnly?: boolean;
  search?: string;
  limit?: number;
}

export interface AdminEventFilters extends PublicEventFilters {
  status?: EventStatus;
}

export type CreateEventPayload = Omit<
  TablesInsert<"events">,
  "id" | "created_at" | "updated_at" | "created_by" | "category" | "status"
> & {
  category?: EventCategory;
  status?: EventStatus;
};

export type UpdateEventPayload = Omit<
  TablesUpdate<"events">,
  "id" | "created_at" | "updated_at" | "created_by" | "category" | "status"
> & {
  category?: EventCategory;
  status?: EventStatus;
};

export interface EventDetails extends EventRow {
  event_schedules: EventSchedule[];
  event_speakers: EventSpeaker[];
}

export type CreateEventSchedulePayload = Omit<
  TablesInsert<"event_schedules">,
  "id" | "created_at" | "updated_at"
>;

export type UpdateEventSchedulePayload = Omit<
  TablesUpdate<"event_schedules">,
  "id" | "event_id" | "created_at" | "updated_at"
>;

export type CreateEventSpeakerPayload = Omit<
  TablesInsert<"event_speakers">,
  "id" | "created_at" | "updated_at"
>;

export type UpdateEventSpeakerPayload = Omit<
  TablesUpdate<"event_speakers">,
  "id" | "event_id" | "created_at" | "updated_at"
>;

export interface MyEventRegistrationItem extends EventRegistration {
  events: EventRow | null;
  event_attendance: EventAttendance | null;
}

export interface EventRegistrationWithAttendee extends EventRegistration {
  profiles: Pick<
    Profile,
    "id" | "full_name" | "email" | "phone" | "university" | "faculty" | "avatar_url"
  > | null;
  event_attendance: EventAttendance | null;
}

/**
 * Fetches published events visible to the public, ordered by start time.
 *
 * @access Public
 * @param filters - Optional category, upcoming-only, search, and limit filters.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns List of published `EventRow` items.
 */
export async function getPublishedEvents(
  filters: PublicEventFilters = {},
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventRow[]>> {
  const supabase = resolveClient(client);
  let query = supabase
    .from("events")
    .select("*")
    .eq("status", "published")
    .order("starts_at", { ascending: true });

  if (filters.category) {
    query = query.eq("category", filters.category);
  }
  if (filters.committeeId) {
    query = query.eq("committee_id", filters.committeeId);
  }
  if (filters.upcomingOnly) {
    query = query.gte("starts_at", new Date().toISOString());
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim();
    query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%,location.ilike.%${q}%`);
  }
  if (filters.limit) {
    query = query.limit(filters.limit);
  }

  const { data, error } = await query;

  if (error) {
    return fail(error, "Failed to load events.");
  }

  return ok(data ?? []);
}

/**
 * Fetches a single event by its unique URL slug.
 *
 * @access Public (`status = 'published'`) | Staff (all statuses)
 * @param slug - Unique event slug.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Matching `EventRow`.
 */
export async function getEventBySlug(
  slug: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventRow>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) {
    return fail(error, "Event not found.");
  }

  return ok(data);
}

/**
 * Fetches a single event by UUID.
 *
 * @access Public (`status = 'published'`) | Staff (all statuses)
 * @param eventId - Event UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Matching `EventRow`.
 */
export async function getEventById(
  eventId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventRow>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", eventId)
    .single();

  if (error) {
    return fail(error, "Event not found.");
  }

  return ok(data);
}

/**
 * Fetches a single event by its unique URL slug along with its ordered
 * schedule items and speakers in a single query.
 *
 * @access Public (`status = 'published'`) | Staff (all statuses)
 * @param slug - Unique event slug.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Matching `EventDetails` with `event_schedules` and `event_speakers`.
 */
export async function getEventDetailsBySlug(
  slug: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventDetails>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("events")
    .select("*, event_schedules(*), event_speakers(*)")
    .eq("slug", slug)
    .order("sort_order", { referencedTable: "event_schedules", ascending: true })
    .order("sort_order", { referencedTable: "event_speakers", ascending: true })
    .single();

  if (error) {
    return fail(error, "Event not found.");
  }

  return ok(data as unknown as EventDetails);
}

/**
 * Fetches a single event by UUID along with its ordered schedule items and
 * speakers in a single query.
 *
 * @access Public (`status = 'published'`) | Staff (all statuses)
 * @param eventId - Event UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Matching `EventDetails` with `event_schedules` and `event_speakers`.
 */
export async function getEventDetailsById(
  eventId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventDetails>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("events")
    .select("*, event_schedules(*), event_speakers(*)")
    .eq("id", eventId)
    .order("sort_order", { referencedTable: "event_schedules", ascending: true })
    .order("sort_order", { referencedTable: "event_speakers", ascending: true })
    .single();

  if (error) {
    return fail(error, "Event not found.");
  }

  return ok(data as unknown as EventDetails);
}

/**
 * Lists ordered schedule items for an event.
 *
 * @access Public (for published events) | Staff (all events)
 * @param eventId - Event UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `EventSchedule`.
 */
export async function getEventSchedules(
  eventId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventSchedule[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("event_schedules")
    .select("*")
    .eq("event_id", eventId)
    .order("sort_order", { ascending: true });

  if (error) {
    return fail(error, "Failed to load event schedule.");
  }

  return ok(data ?? []);
}

/**
 * Creates a schedule item for an event.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param payload - Schedule fields (`event_id`, `time_label`, `title` required).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `EventSchedule`.
 */
export async function createEventSchedule(
  payload: CreateEventSchedulePayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventSchedule>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("event_schedules")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to create schedule item.");
  }

  return ok(data);
}

/**
 * Updates an event schedule item.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param scheduleId - Schedule item UUID.
 * @param updates - Partial schedule fields to update.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `EventSchedule`.
 */
export async function updateEventSchedule(
  scheduleId: string,
  updates: UpdateEventSchedulePayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventSchedule>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("event_schedules")
    .update(updates)
    .eq("id", scheduleId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update schedule item.");
  }

  return ok(data);
}

/**
 * Deletes an event schedule item.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param scheduleId - Schedule item UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteEventSchedule(
  scheduleId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase
    .from("event_schedules")
    .delete()
    .eq("id", scheduleId);

  if (error) {
    return fail(error, "Failed to delete schedule item.");
  }

  return ok(true);
}

/**
 * Lists ordered speakers for an event.
 *
 * @access Public (for published events) | Staff (all events)
 * @param eventId - Event UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `EventSpeaker`.
 */
export async function getEventSpeakers(
  eventId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventSpeaker[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("event_speakers")
    .select("*")
    .eq("event_id", eventId)
    .order("sort_order", { ascending: true });

  if (error) {
    return fail(error, "Failed to load event speakers.");
  }

  return ok(data ?? []);
}

/**
 * Adds a speaker to an event.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param payload - Speaker fields (`event_id`, `name`, `role` required).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `EventSpeaker`.
 */
export async function createEventSpeaker(
  payload: CreateEventSpeakerPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventSpeaker>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("event_speakers")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to add event speaker.");
  }

  return ok(data);
}

/**
 * Updates an event speaker.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param speakerId - Speaker UUID.
 * @param updates - Partial speaker fields to update.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `EventSpeaker`.
 */
export async function updateEventSpeaker(
  speakerId: string,
  updates: UpdateEventSpeakerPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventSpeaker>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("event_speakers")
    .update(updates)
    .eq("id", speakerId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update event speaker.");
  }

  return ok(data);
}

/**
 * Removes a speaker from an event.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param speakerId - Speaker UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteEventSpeaker(
  speakerId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase
    .from("event_speakers")
    .delete()
    .eq("id", speakerId);

  if (error) {
    return fail(error, "Failed to delete event speaker.");
  }

  return ok(true);
}

/**
 * Lists all events across all statuses (including drafts, cancelled, and completed).
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param filters - Optional status, category, search, and limit filters.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `EventRow`.
 */
export async function getAllEvents(
  filters: AdminEventFilters = {},
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventRow[]>> {
  const supabase = resolveClient(client);
  let query = supabase
    .from("events")
    .select("*")
    .order("starts_at", { ascending: false });

  if (filters.status) {
    query = query.eq("status", filters.status);
  }
  if (filters.category) {
    query = query.eq("category", filters.category);
  }
  if (filters.committeeId) {
    query = query.eq("committee_id", filters.committeeId);
  }
  if (filters.upcomingOnly) {
    query = query.gte("starts_at", new Date().toISOString());
  }
  if (filters.search?.trim()) {
    const q = filters.search.trim();
    query = query.or(`title.ilike.%${q}%,slug.ilike.%${q}%,location.ilike.%${q}%`);
  }
  if (filters.limit) {
    query = query.limit(filters.limit);
  }

  const { data, error } = await query;

  if (error) {
    return fail(error, "Failed to load events.");
  }

  return ok(data ?? []);
}

/**
 * Creates a new event.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param payload - Event fields (`title`, `slug`, `starts_at` required).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `EventRow`.
 */
export async function createEvent(
  payload: CreateEventPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventRow>> {
  const supabase = resolveClient(client);
  let { data, error } = await supabase
    .from("events")
    .insert(payload)
    .select()
    .single();

  if (
    error &&
    "is_online" in payload &&
    /is_online|column .* does not exist|schema cache/i.test(error.message)
  ) {
    const rest = { ...payload };
    delete rest.is_online;
    const retry = await supabase
      .from("events")
      .insert(rest)
      .select()
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return fail(error, "Failed to create event.");
  }

  return ok(data);
}

/**
 * Updates an existing event.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param eventId - Event UUID.
 * @param updates - Partial event fields to update.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `EventRow`.
 */
export async function updateEvent(
  eventId: string,
  updates: UpdateEventPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventRow>> {
  const supabase = resolveClient(client);
  let { data, error } = await supabase
    .from("events")
    .update(updates)
    .eq("id", eventId)
    .select()
    .single();

  if (
    error &&
    "is_online" in updates &&
    /is_online|column .* does not exist|schema cache/i.test(error.message)
  ) {
    const rest = { ...updates };
    delete rest.is_online;
    const retry = await supabase
      .from("events")
      .update(rest)
      .eq("id", eventId)
      .select()
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return fail(error, "Failed to update event.");
  }

  return ok(data);
}

/**
 * Fetches the RLS-protected online meeting link for an event.
 * Returns `null` if the viewer is not registered (and not staff), or if no link exists.
 *
 * @access Registered attendees (`status <> 'cancelled'`) | Staff
 */
export async function getEventMeetingLink(
  eventId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventMeetingLink | null>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("event_meeting_links")
    .select("*")
    .eq("event_id", eventId)
    .maybeSingle();

  if (error) {
    // Gracefully return null if the migration hasn't been applied yet or access is restricted
    if (/event_meeting_links|does not exist|schema cache/i.test(error.message)) {
      return ok(null);
    }
    return fail(error, "Failed to load online meeting link.");
  }

  return ok(data ?? null);
}

/**
 * Creates or updates the protected online meeting link for an event.
 * Automatically triggers active in-app notifications for all registered attendees.
 *
 * @access Admin (`admin`, `super_admin`)
 */
export async function upsertEventMeetingLink(
  payload: {
    event_id: string;
    meeting_url: string;
    meeting_platform?: string | null;
    meeting_notes?: string | null;
  },
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventMeetingLink>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("event_meeting_links")
    .upsert(
      {
        event_id: payload.event_id,
        meeting_url: payload.meeting_url.trim(),
        meeting_platform: payload.meeting_platform?.trim() || null,
        meeting_notes: payload.meeting_notes?.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "event_id" }
    )
    .select()
    .single();

  if (error || !data) {
    return fail(error, "Failed to save online meeting link.");
  }

  return ok(data);
}

/**
 * Removes an event's protected online meeting link (e.g. when switched to offline).
 *
 * @access Admin (`admin`, `super_admin`)
 */
export async function deleteEventMeetingLink(
  eventId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase
    .from("event_meeting_links")
    .delete()
    .eq("event_id", eventId);

  if (error && !/event_meeting_links|does not exist|schema cache/i.test(error.message)) {
    return fail(error, "Failed to remove online meeting link.");
  }

  return ok(true);
}

/**
 * Permanently deletes an event.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param eventId - Event UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteEvent(
  eventId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase.from("events").delete().eq("id", eventId);

  if (error) {
    return fail(error, "Failed to delete event.");
  }

  return ok(true);
}

export interface RegisterForEventDetails {
  phone?: string | null;
  nationalId?: string | null;
  certificateName?: string | null;
}

/**
 * Registers the signed-in user for a published, open event.
 * Enforces column-level INSERT grants (`event_id`, `user_id`, `status`,
 * `phone`, `national_id`, `certificate_name`) and triggers capacity validation,
 * attendance row seeding, and a confirmation notification.
 *
 * @access Authenticated
 * @param eventId - Target published event UUID.
 * @param details - Optional attendee registration details (phone, national ID, certificate name).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `EventRegistration`.
 */
export async function registerForEvent(
  eventId: string,
  details?: RegisterForEventDetails,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventRegistration>> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  const { data, error } = await supabase
    .from("event_registrations")
    .insert({
      event_id: eventId,
      user_id: authRes.data,
      status: "registered",
      ...(details?.phone?.trim() ? { phone: details.phone.trim() } : {}),
      ...(details?.nationalId?.trim()
        ? { national_id: details.nationalId.trim() }
        : {}),
      ...(details?.certificateName?.trim()
        ? { certificate_name: details.certificateName.trim() }
        : {}),
    })
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to register for this event.");
  }

  return ok(data);
}

/**
 * Cancels (deletes) the signed-in user's own registration for an event.
 * Blocked by RLS once the user has been checked in (`attended = true`).
 *
 * @access Authenticated (own registration, before attendance check-in)
 * @param registrationId - Registration UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function cancelMyEventRegistration(
  registrationId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  const { error } = await supabase
    .from("event_registrations")
    .delete()
    .eq("id", registrationId)
    .eq("user_id", authRes.data);

  if (error) {
    return fail(error, "Failed to cancel registration.");
  }

  return ok(true);
}

/**
 * Lists the signed-in user's event registrations along with event details and attendance status.
 *
 * @access Authenticated
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `MyEventRegistrationItem`.
 */
export async function getMyEventRegistrations(
  client?: TypedSupabaseClient
): Promise<ServiceResult<MyEventRegistrationItem[]>> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  const { data, error } = await supabase
    .from("event_registrations")
    .select("*, events(*), event_attendance(*)")
    .eq("user_id", authRes.data)
    .order("registered_at", { ascending: false });

  if (error) {
    return fail(error, "Failed to load your event registrations.");
  }

  return ok((data ?? []) as MyEventRegistrationItem[]);
}

/**
 * Checks whether the signed-in user owns a specific registration via the `owns_registration` RPC.
 *
 * @access Authenticated
 * @param registrationId - Registration UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` if the registration belongs to the current user.
 */
export async function ownsRegistration(
  registrationId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<boolean>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase.rpc("owns_registration", {
    p_reg: registrationId,
  });

  if (error) {
    return fail(error, "Failed to verify registration ownership.");
  }

  return ok(Boolean(data));
}

/**
 * Lists all attendee registrations (with profile and check-in status) for a given event.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param eventId - Event UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `EventRegistrationWithAttendee`.
 */
export async function getEventRegistrations(
  eventId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventRegistrationWithAttendee[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("event_registrations")
    .select(
      "*, profiles(id, full_name, email, phone, university, faculty, avatar_url), event_attendance(*)"
    )
    .eq("event_id", eventId)
    .order("registered_at", { ascending: true });

  if (error) {
    return fail(error, "Failed to load event registrations.");
  }

  return ok((data ?? []) as EventRegistrationWithAttendee[]);
}

/**
 * Updates a registration's status (`registered | cancelled | waitlisted`).
 * Only updates the `status` column to respect column-level UPDATE privileges.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param registrationId - Registration UUID.
 * @param status - New `RegistrationStatus`.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `EventRegistration`.
 */
export async function updateRegistrationStatus(
  registrationId: string,
  status: RegistrationStatus,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventRegistration>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("event_registrations")
    .update({ status })
    .eq("id", registrationId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update registration status.");
  }

  return ok(data);
}

/**
 * Removes an attendee registration as staff.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param registrationId - Registration UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteEventRegistration(
  registrationId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase
    .from("event_registrations")
    .delete()
    .eq("id", registrationId);

  if (error) {
    return fail(error, "Failed to delete registration.");
  }

  return ok(true);
}

/**
 * Marks or unmarks attendance for a registration.
 * Respects column-level grants (updates only `attended`; inserts `(registration_id, attended)`
 * only if no attendance row exists yet). Trigger automatically stamps `checked_in_at` and `checked_in_by`.
 *
 * @access Staff (`hr`, `admin`, `super_admin`)
 * @param registrationId - Registration UUID.
 * @param attended - Whether the attendee checked in.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated or created `EventAttendance`.
 */
export async function markEventAttendance(
  registrationId: string,
  attended: boolean,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventAttendance>> {
  const supabase = resolveClient(client);

  const { data: updatedRows, error: updateError } = await supabase
    .from("event_attendance")
    .update({ attended })
    .eq("registration_id", registrationId)
    .select();

  if (updateError) {
    return fail(updateError, "Failed to update attendance.");
  }

  if (updatedRows && updatedRows.length > 0) {
    return ok(updatedRows[0]);
  }

  const { data: inserted, error: insertError } = await supabase
    .from("event_attendance")
    .insert({ registration_id: registrationId, attended })
    .select()
    .single();

  if (insertError) {
    return fail(insertError, "Failed to record attendance.");
  }

  return ok(inserted);
}

/**
 * Reads aggregated registration, attendance, and certificate counts from the
 * `event_admin_stats` view (`security_invoker=true`).
 *
 * @access Staff (`hr`, `admin`, `super_admin`) — authenticated users only see counts over their own RLS-visible rows
 * @param eventId - Optional event UUID to filter to a single event.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Array of `EventAdminStats`.
 */
export async function getEventAdminStats(
  eventId?: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<EventAdminStats[]>> {
  const supabase = resolveClient(client);
  let query = supabase.from("event_admin_stats").select("*");

  if (eventId) {
    query = query.eq("event_id", eventId);
  }

  const { data, error } = await query;

  if (error) {
    return fail(error, "Failed to load event statistics.");
  }

  return ok(data ?? []);
}

