import {
  fail,
  ok,
  requireAuthUserId,
  resolveClient,
  type ServiceResult,
  type TypedSupabaseClient,
} from "@/lib/supabase";
import type {
  AboutMilestone,
  AboutMilestoneCategory,
  AboutPageContent,
  BoardLeader,
  BoardLeaderTier,
  BoardSlotKey,
  Json,
  TablesInsert,
  TablesUpdate,
} from "@/types/database.types";

export interface AboutImpactStat {
  value: string;
  label: string;
}

export interface AboutActionTrack {
  title: string;
  sessions: string;
  trainees: string;
  topics: string;
}

export const DEFAULT_IMPACT_STATS: AboutImpactStat[] = [
  {
    value: "2013",
    label:
      "Founded in November 2013 under the IEEE Egypt Section at South Valley University.",
  },
  {
    value: "155+",
    label:
      "Technical workshops delivered across Electrical, Electronics, Mechanical, and Civil tracks.",
  },
  {
    value: "2,400+",
    label:
      "Students, competing teams, and future engineers reached through flagship branch events.",
  },
];

export const DEFAULT_ACTION_TRACKS: AboutActionTrack[] = [
  {
    title: "Electrical & Electronics",
    sessions: "85+",
    trainees: "80+",
    topics:
      "Arduino, Electronics, Classic Control, PV, Distribution, AI, KNX, PLC, PCB, IoT",
  },
  {
    title: "Mechanical Engineering",
    sessions: "40+",
    trainees: "50+",
    topics: "SolidWorks, CAD Prototyping, Hydraulics & Mechanical Systems",
  },
  {
    title: "Civil & Architecture",
    sessions: "30+",
    trainees: "55+",
    topics:
      "AutoCAD, SAP, Civil Finishes, Architectural Design, Technical Office",
  },
  {
    title: "Seminars & Site Visits",
    sessions: "16+",
    trainees: "170+",
    topics:
      "PM & BIM, Saveto Egypt, Engineer Preparation & Industrial Field Visits",
  },
];

export const DEFAULT_ABOUT_PAGE_CONTENT: AboutPageContent = {
  id: "main",
  hero_badge: "IEEE Egypt Section · Since Nov 2013",
  hero_title_prefix: "Empowering Future",
  hero_title_highlight: "Engineers",
  hero_title_suffix: "Through Technology",
  hero_description:
    "Founded in November 2013 under the IEEE Egypt Section, IEEE South Valley University Student Branch serves Electronics & Communications, Electrical Power, Mechanical, and Computer Engineering — while welcoming students across all faculties with technical workshops, soft-skills training, competitions, and flagship events.",
  mission_title: "Our Mission",
  mission_description:
    "IEEE's core purpose is to foster technological innovation and excellence for the benefit of humanity.",
  vision_title: "Our Vision",
  vision_description:
    "Enhancing the engineering sense of students through creating a leading technical community, keeping pace with current technological advancements, and improving interpersonal skills for a better Egypt.",
  story_eyebrow: "Our Story · Since 2013",
  story_title: "Over a decade of engineering impact in Qena.",
  story_description:
    "IEEE (Institute of Electrical and Electronics Engineers) is a global nongovernmental organization dedicated to advancing technology for humanity. At South Valley University, our student branch bridges classroom theory and real engineering practice through robotics competitions, specialized tracks, seminars, and industry visits.",
  story_departments: [
    "Electronics & Communications",
    "Electrical Power",
    "Mechanical Engineering",
    "Computer Engineering",
    "All SVU Faculties",
  ],
  impact_stats: DEFAULT_IMPACT_STATS as unknown as Json,
  action_tracks: DEFAULT_ACTION_TRACKS as unknown as Json,
  spotlight_title: "Built by students. Backed by IEEE.",
  spotlight_description:
    "From hands-on robotics arenas and technical workshops to IEEE Egypt Section collaborations, every season prepares students to engineer real-world solutions.",
  spotlight_image_url: "/about/about-cta-section.jpg",
  spotlight_video_url: null,
  spotlight_video_label: "Watch branch highlight",
  spotlight_video_duration: "2 min",
  architecture_title: "Organizational Architecture",
  architecture_subtitle:
    "The leadership hierarchy and execution committees powering IEEE SVU SB",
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

export const DEFAULT_ABOUT_MILESTONES: AboutMilestone[] = [
  {
    id: "default-2013",
    year_label: "Nov 2013",
    title: "IEEE SVU Student Branch Founded",
    description:
      "Established at South Valley University Faculty of Engineering in Qena under the IEEE Egypt Section, launching technical tracks and student leadership programs.",
    category: "milestone",
    attendees_label: "4 Core Depts",
    teams_label: "IEEE Egypt",
    tags: ["Branch Founding", "IEEE Egypt Section", "Qena"],
    image_url: null,
    sort_order: 1,
    is_active: true,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  },
  {
    id: "default-2016",
    year_label: "2016 / 2017",
    title: "Make It Go",
    description:
      "Line-follower robotics competition where student teams engineered autonomous robots to navigate high-speed black-line tracks and reach the finish line.",
    category: "robotics",
    attendees_label: "200 Attendees",
    teams_label: "10 Teams",
    tags: ["Line Follower", "Robotics"],
    image_url: null,
    sort_order: 2,
    is_active: true,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  },
  {
    id: "default-2017",
    year_label: "2017 / 2018",
    title: "Pick Rules",
    description:
      "Gripper robotics competition challenging teams to design mechanical arms that pick up boxes from the start zone and transport them across bridges and barriers.",
    category: "robotics",
    attendees_label: "250 Attendees",
    teams_label: "11 Teams",
    tags: ["Gripper Robot", "Autonomous Cargo"],
    image_url: null,
    sort_order: 3,
    is_active: true,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  },
  {
    id: "default-2018",
    year_label: "2018 / 2019",
    title: "Robocup",
    description:
      "Wireless soccer robot knockout tournament where each squad built a two-robot football team — one goalkeeper and one striker — competing head-to-head.",
    category: "robotics",
    attendees_label: "320 Attendees",
    teams_label: "16 Teams",
    tags: ["Wireless Control", "Robot Soccer"],
    image_url: null,
    sort_order: 4,
    is_active: true,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  },
  {
    id: "default-2019",
    year_label: "2019 / 2020",
    title: "Crack On Track",
    description:
      "Expanded campus-wide engineering competition bringing 500 attendees together around precision robotics navigation and applied engineering design.",
    category: "robotics",
    attendees_label: "500 Attendees",
    teams_label: "10 Teams",
    tags: ["Track Robotics", "Engineering Challenge"],
    image_url: null,
    sort_order: 5,
    is_active: true,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  },
  {
    id: "default-2020",
    year_label: "2020 / 2021",
    title: "Survive Till End",
    description:
      "Hybrid online and on-campus double competition combining Capture-the-Flag robotics with the 7-Richter earthquake-resistant structural design challenge.",
    category: "robotics",
    attendees_label: "250 Attendees",
    teams_label: "30 Teams",
    tags: ["Capture the Flag", "7-Richter Civil", "Hybrid"],
    image_url: null,
    sort_order: 6,
    is_active: true,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  },
  {
    id: "default-2021",
    year_label: "2021 / 2022",
    title: "PLUS! — 1st Edition",
    description:
      "Two-day flagship conference pairing keynote talks and sessions with three competitions: head-to-head Robotics, Spaghetti Bridge Design, and Mechanical Software Design.",
    category: "plus",
    attendees_label: "320 Attendees",
    teams_label: "37 Teams",
    tags: ["Robotics", "Spaghetti Bridge", "Mechanical CAD"],
    image_url: null,
    sort_order: 7,
    is_active: true,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  },
  {
    id: "default-2022",
    year_label: "2022 / 2023",
    title: "PLUS! — 2nd Edition",
    description:
      "Two-day annual edition combining industry talks with the WeWa Firefighting Robotics challenge and an applied Mechanical engineering competition.",
    category: "plus",
    attendees_label: "250 Attendees",
    teams_label: "20 Teams",
    tags: ["WeWa Firefighting", "Mechanical Track", "Talks"],
    image_url: null,
    sort_order: 8,
    is_active: true,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  },
  {
    id: "default-2023",
    year_label: "2023 / 2024",
    title: "PLUS! — 3rd Edition",
    description:
      "Our largest multi-disciplinary annual flagship hosting Robotics, Classic Control, Civil & Architectural Design, and Dr. Hydro Mechanical competitions.",
    category: "plus",
    attendees_label: "400 Attendees",
    teams_label: "48 Teams",
    tags: ["Robotics", "Classic Control", "Civil & Arch", "Dr. Hydro"],
    image_url: null,
    sort_order: 9,
    is_active: true,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  },
];

export function parseImpactStats(raw: Json | null | undefined): AboutImpactStat[] {
  if (!Array.isArray(raw)) return DEFAULT_IMPACT_STATS;
  const parsed = raw
    .filter(
      (item): item is { value: string; label: string } =>
        Boolean(item) &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        typeof (item as Record<string, unknown>).value === "string" &&
        typeof (item as Record<string, unknown>).label === "string"
    )
    .map((item) => ({
      value: item.value.trim(),
      label: item.label.trim(),
    }))
    .filter((item) => item.value.length > 0 && item.label.length > 0);
  return parsed.length > 0 ? parsed : DEFAULT_IMPACT_STATS;
}

export function parseActionTracks(
  raw: Json | null | undefined
): AboutActionTrack[] {
  if (!Array.isArray(raw)) return DEFAULT_ACTION_TRACKS;
  const parsed = raw
    .filter(
      (item): item is {
        title: string;
        sessions: string;
        trainees: string;
        topics: string;
      } =>
        Boolean(item) &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        typeof (item as Record<string, unknown>).title === "string"
    )
    .map((item) => ({
      title: String(item.title ?? "").trim(),
      sessions: String(item.sessions ?? "").trim(),
      trainees: String(item.trainees ?? "").trim(),
      topics: String(item.topics ?? "").trim(),
    }))
    .filter((item) => item.title.length > 0);
  return parsed.length > 0 ? parsed : DEFAULT_ACTION_TRACKS;
}

export type UpdateAboutPageContentPayload = Omit<
  TablesUpdate<"about_page_content">,
  "id" | "updated_by" | "updated_at"
>;

export type CreateBoardLeaderPayload = Omit<
  TablesInsert<"board_leaders">,
  "id" | "created_at" | "updated_at" | "tier" | "slot_key"
> & {
  tier?: BoardLeaderTier;
  slot_key?: BoardSlotKey | null;
};

export type UpdateBoardLeaderPayload = Omit<
  TablesUpdate<"board_leaders">,
  "id" | "created_at" | "updated_at" | "tier" | "slot_key"
> & {
  tier?: BoardLeaderTier;
  slot_key?: BoardSlotKey | null;
};

export type CreateAboutMilestonePayload = Omit<
  TablesInsert<"about_milestones">,
  "id" | "created_at" | "updated_at" | "category"
> & {
  category?: AboutMilestoneCategory;
};

export type UpdateAboutMilestonePayload = Omit<
  TablesUpdate<"about_milestones">,
  "id" | "created_at" | "updated_at" | "category"
> & {
  category?: AboutMilestoneCategory;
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
 * Fetches active About Us timeline milestones visible on `/about`.
 *
 * @access Public
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Active `AboutMilestone` rows ordered by `sort_order`.
 */
export async function getActiveAboutMilestones(
  client?: TypedSupabaseClient
): Promise<ServiceResult<AboutMilestone[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("about_milestones")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return fail(error, "Failed to load branch milestones.");
  }

  return ok(data ?? []);
}

/**
 * Fetches all About Us timeline milestones (including hidden) for the Admin Dashboard.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns All `AboutMilestone` rows ordered by `sort_order`.
 */
export async function getAllAboutMilestones(
  client?: TypedSupabaseClient
): Promise<ServiceResult<AboutMilestone[]>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("about_milestones")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return fail(error, "Failed to load branch milestones.");
  }

  return ok(data ?? []);
}

/**
 * Creates a new branch timeline milestone for the About Us story section.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param payload - Milestone details (`year_label`, `title`, `description`, etc.).
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Created `AboutMilestone`.
 */
export async function createAboutMilestone(
  payload: CreateAboutMilestonePayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<AboutMilestone>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("about_milestones")
    .insert({
      ...payload,
      category: payload.category ?? "event",
    })
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to add timeline milestone.");
  }

  return ok(data);
}

/**
 * Updates an existing About Us timeline milestone.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param milestoneId - Milestone UUID.
 * @param updates - Partial milestone fields.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns Updated `AboutMilestone`.
 */
export async function updateAboutMilestone(
  milestoneId: string,
  updates: UpdateAboutMilestonePayload,
  client?: TypedSupabaseClient
): Promise<ServiceResult<AboutMilestone>> {
  const supabase = resolveClient(client);
  const { data, error } = await supabase
    .from("about_milestones")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", milestoneId)
    .select()
    .single();

  if (error) {
    return fail(error, "Failed to update timeline milestone.");
  }

  return ok(data);
}

/**
 * Deletes an About Us timeline milestone.
 *
 * @access Admin (`admin`, `super_admin`)
 * @param milestoneId - Milestone UUID.
 * @param client - Optional Supabase client (defaults to browser client).
 * @returns `true` on success.
 */
export async function deleteAboutMilestone(
  milestoneId: string,
  client?: TypedSupabaseClient
): Promise<ServiceResult<true>> {
  const supabase = resolveClient(client);
  const { error } = await supabase
    .from("about_milestones")
    .delete()
    .eq("id", milestoneId);

  if (error) {
    return fail(error, "Failed to delete timeline milestone.");
  }

  return ok(true);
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
 * @param payload - Leader details (`full_name`, `role_title`, `tier`, `slot_key`, etc.).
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
