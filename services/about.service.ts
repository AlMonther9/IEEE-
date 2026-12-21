import {
  fail,
  ok,
  requireAuthUserId,
  resolveClient,
  type ServiceResult,
  type TypedSupabaseClient,
} from "@/lib/supabase";
import type {
  AboutPageContent,
  BoardLeader,
  BoardLeaderTier,
  TablesInsert,
  TablesUpdate,
} from "@/types/database.types";

export const DEFAULT_ABOUT_PAGE_CONTENT: AboutPageContent = {
  id: "main",
  hero_badge: "Established 2020",
  hero_title_prefix: "Empowering Future",
  hero_title_highlight: "Engineers",
  hero_title_suffix: "Through Technology",
  hero_description:
    "IEEE SVU Student Branch is a dynamic student community that promotes technical learning, innovation, and professional growth. The branch provides students with opportunities to develop technical skills, engage in hands-on projects, and connect with the global IEEE network, preparing them to become future technology leaders.",
  mission_title: "Our Mission",
  mission_description:
    "To support students in developing technical and professional skills through workshops, projects, and community engagement, while fostering innovation and collaboration in line with IEEE values.",
  vision_title: "Our Vision",
  vision_description:
    "To be a leading student community that inspires innovation, empowers future engineers, and contributes to technological advancement locally and globally.",
  architecture_title: "Organizational Architecture",
  architecture_subtitle:
    "The neural network powering our leadership and execution committees",
  cta_title_line1: "Join the Network.",
  cta_title_line2: "Be Part of the Architecture",
  cta_description:
    "Join a community of innovation, leaders, and dreamers. Your journey into the future of engineering starts with a single click.",
  cta_button_label: "JOIN THE TEAM",
  cta_button_href: "/join",
  cta_background_url: "/about/about-cta-section.jpg",
  updated_by: null,
  updated_at: new Date(0).toISOString(),
};

export type UpdateAboutPageContentPayload = Omit<
  TablesUpdate<"about_page_content">,
  "id" | "updated_by" | "updated_at"
>;

export type CreateBoardLeaderPayload = Omit<
  TablesInsert<"board_leaders">,
  "id" | "created_at" | "updated_at" | "tier"
> & {
  tier?: BoardLeaderTier;
};

export type UpdateBoardLeaderPayload = Omit<
  TablesUpdate<"board_leaders">,
  "id" | "created_at" | "updated_at" | "tier"
> & {
  tier?: BoardLeaderTier;
};

/**
 * Fetches the singleton About Us page content (`id = 'main'`).
 *
 * @access Public
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `AboutPageContent` row.
 */
export async function getAboutPageContent(
  client?: TypedSupabaseClient
): Promise<ServiceResult<AboutPageContent>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("about_page_content")
    .select("*")
    .eq("id", "main")
    .maybeSingle();

  if (error) {
    return fail(error, "Failed to load About Us content.");
  }

  return ok(data ?? DEFAULT_ABOUT_PAGE_CONTENT);
}

/**
 * Updates (or initializes) the singleton About Us page content (`id = 'main'`).
 *
 * @access Admin (`admin`, `super_admin`)
 * @param updates - Partial About Us page fields.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `AboutPageContent`.
 */
export async function updateAboutPageContent(
  updates: UpdateAboutPageContentPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<AboutPageContent>> {
  const supabase = resolveClient(client);
  const authRes = await requireAuthUserId(supabase);
  if (authRes.error) return authRes;

  const { data, error } = await supabase
    .from("about_page_content")
    .upsert(
      {
        id: "main",
        ...updates,
        updated_by: authRes.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to save About Us content.");
  }

  return ok(data);
}

/**
 * Fetches active Executive Board leaders visible on the public About Us page,
 * ordered by display order.
 *
 * @access Public
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Active `BoardLeader` rows.
 */
export async function getActiveBoardLeaders(
  client?: TypedSupabaseClient
): Promise<ServiceResult<BoardLeader[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("board_leaders")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return fail(error, "Failed to load board leaders.");
  }

  return ok(data ?? []);
}

/**
 * Fetches all Executive Board leaders (including hidden) for the Admin Dashboard.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns All `BoardLeader` rows ordered by tier and sort order.
 */
export async function getAllBoardLeaders(
  client?: TypedSupabaseClient
): Promise<ServiceResult<BoardLeader[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("board_leaders")
    .select("*")
    .order("tier", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return fail(error, "Failed to load board leaders.");
  }

  return ok(data ?? []);
}

/**
 * Creates a new Executive Board leader for the About Us Organizational Architecture.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param payload - Leader details (`full_name`, `role_title`, `tier`, etc.).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `BoardLeader`.
 */
export async function createBoardLeader(
  payload: CreateBoardLeaderPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<BoardLeader>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("board_leaders")
    .insert({
      ...payload,
      tier: payload.tier ?? "executive",
    })
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to add board leader.");
  }

  return ok(data);
}

/**
 * Updates an existing Executive Board leader.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param leaderId - Board leader UUID.
 * @param updates - Partial leader fields.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `BoardLeader`.
 */
export async function updateBoardLeader(
  leaderId: string,
  updates: UpdateBoardLeaderPayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<BoardLeader>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("board_leaders")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", leaderId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update board leader.");
  }

  return ok(data);
}

/**
 * Deletes an Executive Board leader.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param leaderId - Board leader UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteBoardLeader(
  leaderId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase
    .from("board_leaders")
    .delete()
    .eq("id", leaderId);

  if (error) {
    return fail(error, "Failed to remove board leader.");
  }

  return ok(true);
}

