-- ============================================================================
-- IEEE SVU SB — About Us CMS Schema (Dynamic Page Copy, Timeline, Board & Committees)
-- ============================================================================
-- Run this migration once in Supabase SQL Editor.
-- Idempotent: safe to re-run without overwriting existing admin edits.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Singleton About Us Page Content (`public.about_page_content`)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.about_page_content (
  id text PRIMARY KEY DEFAULT 'main' CHECK (id = 'main'),
  hero_badge text NOT NULL DEFAULT 'IEEE Egypt Section · Since Nov 2013',
  hero_title_prefix text NOT NULL DEFAULT 'Empowering Future',
  hero_title_highlight text NOT NULL DEFAULT 'Engineers',
  hero_title_suffix text NOT NULL DEFAULT 'Through Technology',
  hero_description text NOT NULL DEFAULT 'Founded in November 2013 under the IEEE Egypt Section, IEEE South Valley University Student Branch serves Electronics & Communications, Electrical Power, Mechanical, and Computer Engineering — while welcoming students across all faculties with technical workshops, soft-skills training, competitions, and flagship events.',
  mission_title text NOT NULL DEFAULT 'Our Mission',
  mission_description text NOT NULL DEFAULT 'IEEE''s core purpose is to foster technological innovation and excellence for the benefit of humanity.',
  vision_title text NOT NULL DEFAULT 'Our Vision',
  vision_description text NOT NULL DEFAULT 'Enhancing the engineering sense of students through creating a leading technical community, keeping pace with current technological advancements, and improving interpersonal skills for a better Egypt.',
  story_eyebrow text NOT NULL DEFAULT 'Our Story · Since 2013',
  story_title text NOT NULL DEFAULT 'Over a decade of engineering impact in Qena.',
  story_description text NOT NULL DEFAULT 'IEEE (Institute of Electrical and Electronics Engineers) is a global nongovernmental organization dedicated to advancing technology for humanity. At South Valley University, our student branch bridges classroom theory and real engineering practice through robotics competitions, specialized tracks, seminars, and industry visits.',
  story_departments text[] NOT NULL DEFAULT ARRAY[
    'Electronics & Communications',
    'Electrical Power',
    'Mechanical Engineering',
    'Computer Engineering',
    'All SVU Faculties'
  ]::text[],
  impact_stats jsonb NOT NULL DEFAULT '[
    {"value":"2013","label":"Founded in November 2013 under the IEEE Egypt Section at South Valley University."},
    {"value":"155+","label":"Technical workshops delivered across Electrical, Electronics, Mechanical, and Civil tracks."},
    {"value":"2,400+","label":"Students, competing teams, and future engineers reached through flagship branch events."}
  ]'::jsonb,
  action_tracks jsonb NOT NULL DEFAULT '[
    {"title":"Electrical & Electronics","sessions":"85+","trainees":"80+","topics":"Arduino, Electronics, Classic Control, PV, Distribution, AI, KNX, PLC, PCB, IoT"},
    {"title":"Mechanical Engineering","sessions":"40+","trainees":"50+","topics":"SolidWorks, CAD Prototyping, Hydraulics & Mechanical Systems"},
    {"title":"Civil & Architecture","sessions":"30+","trainees":"55+","topics":"AutoCAD, SAP, Civil Finishes, Architectural Design, Technical Office"},
    {"title":"Seminars & Site Visits","sessions":"16+","trainees":"170+","topics":"PM & BIM, Saveto Egypt, Engineer Preparation & Industrial Field Visits"}
  ]'::jsonb,
  spotlight_title text NOT NULL DEFAULT 'Built by students. Backed by IEEE.',
  spotlight_description text NOT NULL DEFAULT 'From hands-on robotics arenas and technical workshops to IEEE Egypt Section collaborations, every season prepares students to engineer real-world solutions.',
  spotlight_image_url text DEFAULT '/about/about-cta-section.jpg',
  spotlight_video_url text,
  spotlight_video_label text NOT NULL DEFAULT 'Watch branch highlight',
  spotlight_video_duration text NOT NULL DEFAULT '2 min',
  architecture_title text NOT NULL DEFAULT 'Organizational Architecture',
  architecture_subtitle text NOT NULL DEFAULT 'The leadership hierarchy and execution committees powering IEEE SVU SB',
  cta_title_line1 text NOT NULL DEFAULT 'Join the Network.',
  cta_title_line2 text NOT NULL DEFAULT 'Be Part of the Architecture',
  cta_description text NOT NULL DEFAULT 'Join a community of innovation, leaders, and dreamers. Your journey into the future of engineering starts with a single click.',
  cta_button_label text NOT NULL DEFAULT 'JOIN THE TEAM',
  cta_button_href text NOT NULL DEFAULT '/join',
  cta_background_url text DEFAULT '/about/about-cta-section.jpg',
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ensure newly added columns exist if the table was created by an earlier revision
ALTER TABLE public.about_page_content
  ADD COLUMN IF NOT EXISTS story_eyebrow text NOT NULL DEFAULT 'Our Story · Since 2013',
  ADD COLUMN IF NOT EXISTS story_title text NOT NULL DEFAULT 'Over a decade of engineering impact in Qena.',
  ADD COLUMN IF NOT EXISTS story_description text NOT NULL DEFAULT 'IEEE (Institute of Electrical and Electronics Engineers) is a global nongovernmental organization dedicated to advancing technology for humanity. At South Valley University, our student branch bridges classroom theory and real engineering practice through robotics competitions, specialized tracks, seminars, and industry visits.',
  ADD COLUMN IF NOT EXISTS story_departments text[] NOT NULL DEFAULT ARRAY[
    'Electronics & Communications',
    'Electrical Power',
    'Mechanical Engineering',
    'Computer Engineering',
    'All SVU Faculties'
  ]::text[],
  ADD COLUMN IF NOT EXISTS impact_stats jsonb NOT NULL DEFAULT '[
    {"value":"2013","label":"Founded in November 2013 under the IEEE Egypt Section at South Valley University."},
    {"value":"155+","label":"Technical workshops delivered across Electrical, Electronics, Mechanical, and Civil tracks."},
    {"value":"2,400+","label":"Students, competing teams, and future engineers reached through flagship branch events."}
  ]'::jsonb,
  ADD COLUMN IF NOT EXISTS action_tracks jsonb NOT NULL DEFAULT '[
    {"title":"Electrical & Electronics","sessions":"85+","trainees":"80+","topics":"Arduino, Electronics, Classic Control, PV, Distribution, AI, KNX, PLC, PCB, IoT"},
    {"title":"Mechanical Engineering","sessions":"40+","trainees":"50+","topics":"SolidWorks, CAD Prototyping, Hydraulics & Mechanical Systems"},
    {"title":"Civil & Architecture","sessions":"30+","trainees":"55+","topics":"AutoCAD, SAP, Civil Finishes, Architectural Design, Technical Office"},
    {"title":"Seminars & Site Visits","sessions":"16+","trainees":"170+","topics":"PM & BIM, Saveto Egypt, Engineer Preparation & Industrial Field Visits"}
  ]'::jsonb,
  ADD COLUMN IF NOT EXISTS spotlight_title text NOT NULL DEFAULT 'Built by students. Backed by IEEE.',
  ADD COLUMN IF NOT EXISTS spotlight_description text NOT NULL DEFAULT 'From hands-on robotics arenas and technical workshops to IEEE Egypt Section collaborations, every season prepares students to engineer real-world solutions.',
  ADD COLUMN IF NOT EXISTS spotlight_image_url text DEFAULT '/about/about-cta-section.jpg',
  ADD COLUMN IF NOT EXISTS spotlight_video_url text,
  ADD COLUMN IF NOT EXISTS spotlight_video_label text NOT NULL DEFAULT 'Watch branch highlight',
  ADD COLUMN IF NOT EXISTS spotlight_video_duration text NOT NULL DEFAULT '2 min';

INSERT INTO public.about_page_content (id)
VALUES ('main')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.about_page_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read about page content" ON public.about_page_content;
CREATE POLICY "Public can read about page content"
  ON public.about_page_content
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can insert about page content" ON public.about_page_content;
CREATE POLICY "Admins can insert about page content"
  ON public.about_page_content
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update about page content" ON public.about_page_content;
CREATE POLICY "Admins can update about page content"
  ON public.about_page_content
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT ON public.about_page_content TO anon, authenticated;
GRANT INSERT, UPDATE ON public.about_page_content TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. Branch Legacy & Flagship Timeline (`public.about_milestones`)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.about_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year_label text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL DEFAULT 'event' CHECK (category IN ('milestone', 'robotics', 'plus', 'event')),
  attendees_label text,
  teams_label text,
  tags text[] NOT NULL DEFAULT '{}'::text[],
  image_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_about_milestones_sort
  ON public.about_milestones (sort_order, created_at);

ALTER TABLE public.about_milestones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read active milestones" ON public.about_milestones;
CREATE POLICY "Public can read active milestones"
  ON public.about_milestones
  FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage milestones" ON public.about_milestones;
CREATE POLICY "Admins can manage milestones"
  ON public.about_milestones
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT ON public.about_milestones TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.about_milestones TO authenticated;

-- Seed authentic IEEE SVU SB history from the official branch proposal ONLY if empty
INSERT INTO public.about_milestones (
  year_label, title, description, category, attendees_label, teams_label, tags, sort_order
)
SELECT * FROM (
  VALUES
    (
      'Nov 2013',
      'IEEE SVU Student Branch Founded',
      'Established at South Valley University Faculty of Engineering in Qena under the IEEE Egypt Section, launching technical tracks and student leadership programs.',
      'milestone',
      '4 Core Depts',
      'IEEE Egypt',
      ARRAY['Branch Founding', 'IEEE Egypt Section', 'Qena'],
      1
    ),
    (
      '2016 / 2017',
      'Make It Go',
      'Line-follower robotics competition where student teams engineered autonomous robots to navigate high-speed black-line tracks and reach the finish line.',
      'robotics',
      '200 Attendees',
      '10 Teams',
      ARRAY['Line Follower', 'Robotics'],
      2
    ),
    (
      '2017 / 2018',
      'Pick Rules',
      'Gripper robotics competition challenging teams to design mechanical arms that pick up boxes from the start zone and transport them across bridges and barriers.',
      'robotics',
      '250 Attendees',
      '11 Teams',
      ARRAY['Gripper Robot', 'Autonomous Cargo'],
      3
    ),
    (
      '2018 / 2019',
      'Robocup',
      'Wireless soccer robot knockout tournament where each squad built a two-robot football team — one goalkeeper and one striker — competing head-to-head.',
      'robotics',
      '320 Attendees',
      '16 Teams',
      ARRAY['Wireless Control', 'Robot Soccer'],
      4
    ),
    (
      '2019 / 2020',
      'Crack On Track',
      'Expanded campus-wide engineering competition bringing 500 attendees together around precision robotics navigation and applied engineering design.',
      'robotics',
      '500 Attendees',
      '10 Teams',
      ARRAY['Track Robotics', 'Engineering Challenge'],
      5
    ),
    (
      '2020 / 2021',
      'Survive Till End',
      'Hybrid online and on-campus double competition combining Capture-the-Flag robotics with the 7-Richter earthquake-resistant structural design challenge.',
      'robotics',
      '250 Attendees',
      '30 Teams',
      ARRAY['Capture the Flag', '7-Richter Civil', 'Hybrid'],
      6
    ),
    (
      '2021 / 2022',
      'PLUS! — 1st Edition',
      'Two-day flagship conference pairing keynote talks and sessions with three competitions: head-to-head Robotics, Spaghetti Bridge Design, and Mechanical Software Design.',
      'plus',
      '320 Attendees',
      '37 Teams',
      ARRAY['Robotics', 'Spaghetti Bridge', 'Mechanical CAD'],
      7
    ),
    (
      '2022 / 2023',
      'PLUS! — 2nd Edition',
      'Two-day annual edition combining industry talks with the WeWa Firefighting Robotics challenge and an applied Mechanical engineering competition.',
      'plus',
      '250 Attendees',
      '20 Teams',
      ARRAY['WeWa Firefighting', 'Mechanical Track', 'Talks'],
      8
    ),
    (
      '2023 / 2024',
      'PLUS! — 3rd Edition',
      'Our largest multi-disciplinary annual flagship hosting Robotics, Classic Control, Civil & Architectural Design, and Dr. Hydro Mechanical competitions.',
      'plus',
      '400 Attendees',
      '48 Teams',
      ARRAY['Robotics', 'Classic Control', 'Civil & Arch', 'Dr. Hydro'],
      9
    )
) AS seed_rows(year_label, title, description, category, attendees_label, teams_label, tags, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.about_milestones LIMIT 1);

-- ----------------------------------------------------------------------------
-- 3. Executive Board Leaders (`public.board_leaders`)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.board_leaders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  role_title text NOT NULL,
  tier text NOT NULL DEFAULT 'executive' CHECK (tier IN ('chairman', 'executive')),
  slot_key text CHECK (slot_key IS NULL OR slot_key IN ('chairman', 'vice_technical', 'vice_non_technical', 'web_master', 'secretary', 'treasurer')),
  avatar_url text,
  linkedin_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.board_leaders
  ADD COLUMN IF NOT EXISTS slot_key text CHECK (slot_key IS NULL OR slot_key IN ('chairman', 'vice_technical', 'vice_non_technical', 'web_master', 'secretary', 'treasurer'));

CREATE INDEX IF NOT EXISTS idx_board_leaders_tier_sort
  ON public.board_leaders (tier, sort_order, created_at);

ALTER TABLE public.board_leaders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read active board leaders" ON public.board_leaders;
CREATE POLICY "Public can read active board leaders"
  ON public.board_leaders
  FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage board leaders" ON public.board_leaders;
CREATE POLICY "Admins can manage board leaders"
  ON public.board_leaders
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT ON public.board_leaders TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.board_leaders TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. Enrich `public.committees` with About Us Drawer & Display Fields
-- ----------------------------------------------------------------------------
ALTER TABLE public.committees
  ADD COLUMN IF NOT EXISTS full_name text,
  ADD COLUMN IF NOT EXISTS icon_url text,
  ADD COLUMN IF NOT EXISTS member_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stat_label text,
  ADD COLUMN IF NOT EXISTS stat_value text,
  ADD COLUMN IF NOT EXISTS tasks text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS achievements text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;

UPDATE public.committees
SET
  full_name = COALESCE(NULLIF(full_name, ''), 'Public Relations'),
  stat_label = COALESCE(NULLIF(stat_label, ''), 'Partnerships'),
  tasks = CASE WHEN cardinality(tasks) = 0 THEN ARRAY[
    'Manage media relations and press releases',
    'Build partnerships with industry sponsors',
    'Coordinate with other IEEE chapters'
  ] ELSE tasks END,
  sort_order = CASE WHEN sort_order = 0 THEN 1 ELSE sort_order END
WHERE upper(name) = 'PR';

UPDATE public.committees
SET
  full_name = COALESCE(NULLIF(full_name, ''), 'Organizing Committee'),
  stat_label = COALESCE(NULLIF(stat_label, ''), 'Events'),
  tasks = CASE WHEN cardinality(tasks) = 0 THEN ARRAY[
    'Define event plans and master schedules',
    'Manage operations readiness before launch',
    'Coordinate cross-committee execution'
  ] ELSE tasks END,
  sort_order = CASE WHEN sort_order = 0 THEN 2 ELSE sort_order END
WHERE upper(name) = 'OC';

UPDATE public.committees
SET
  full_name = COALESCE(NULLIF(full_name, ''), 'Web Development'),
  stat_label = COALESCE(NULLIF(stat_label, ''), 'Projects'),
  tasks = CASE WHEN cardinality(tasks) = 0 THEN ARRAY[
    'Develop and maintain website and event pages',
    'Build registration and automation interfaces',
    'Improve UX, accessibility, and front-end performance'
  ] ELSE tasks END,
  sort_order = CASE WHEN sort_order = 0 THEN 3 ELSE sort_order END
WHERE upper(name) = 'WEB';

UPDATE public.committees
SET
  full_name = COALESCE(NULLIF(full_name, ''), 'Human Resources'),
  stat_label = COALESCE(NULLIF(stat_label, ''), 'Sessions'),
  tasks = CASE WHEN cardinality(tasks) = 0 THEN ARRAY[
    'Run recruitment and onboarding cycles',
    'Track member progress and performance',
    'Organize engagement and team-building activities'
  ] ELSE tasks END,
  sort_order = CASE WHEN sort_order = 0 THEN 4 ELSE sort_order END
WHERE upper(name) = 'HR';

UPDATE public.committees
SET
  full_name = COALESCE(NULLIF(full_name, ''), 'Fundraising'),
  stat_label = COALESCE(NULLIF(stat_label, ''), 'Partners'),
  tasks = CASE WHEN cardinality(tasks) = 0 THEN ARRAY[
    'Create sponsorship packages and outreach plans',
    'Maintain relationships with corporate partners',
    'Align funding with event and project goals'
  ] ELSE tasks END,
  sort_order = CASE WHEN sort_order = 0 THEN 5 ELSE sort_order END
WHERE upper(name) = 'FR';

UPDATE public.committees
SET
  full_name = COALESCE(NULLIF(full_name, ''), 'Social Media'),
  stat_label = COALESCE(NULLIF(stat_label, ''), 'Reach'),
  tasks = CASE WHEN cardinality(tasks) = 0 THEN ARRAY[
    'Build content calendars and campaigns',
    'Cover events with real-time publishing',
    'Monitor analytics and optimize growth'
  ] ELSE tasks END,
  sort_order = CASE WHEN sort_order = 0 THEN 6 ELSE sort_order END
WHERE upper(name) = 'SM';

UPDATE public.committees
SET
  full_name = COALESCE(NULLIF(full_name, ''), 'Civil Engineering'),
  stat_label = COALESCE(NULLIF(stat_label, ''), 'Workshops'),
  tasks = CASE WHEN cardinality(tasks) = 0 THEN ARRAY[
    'Design technical workshops and practical labs',
    'Host domain experts and mentorship circles',
    'Support civil-themed competitions and projects'
  ] ELSE tasks END,
  sort_order = CASE WHEN sort_order = 0 THEN 7 ELSE sort_order END
WHERE upper(name) = 'CIVIL';

UPDATE public.committees
SET
  full_name = COALESCE(NULLIF(full_name, ''), 'Mechanical Engineering'),
  stat_label = COALESCE(NULLIF(stat_label, ''), 'Prototypes'),
  tasks = CASE WHEN cardinality(tasks) = 0 THEN ARRAY[
    'Run CAD and design workshops',
    'Coordinate prototype-focused project tracks',
    'Prepare teams for engineering contests'
  ] ELSE tasks END,
  sort_order = CASE WHEN sort_order = 0 THEN 8 ELSE sort_order END
WHERE upper(name) = 'MECH';

UPDATE public.committees
SET
  full_name = COALESCE(NULLIF(full_name, ''), 'Power & Energy'),
  stat_label = COALESCE(NULLIF(stat_label, ''), 'Seminars'),
  tasks = CASE WHEN cardinality(tasks) = 0 THEN ARRAY[
    'Host power systems technical sessions',
    'Create study groups for core power topics',
    'Lead energy-oriented project initiatives'
  ] ELSE tasks END,
  sort_order = CASE WHEN sort_order = 0 THEN 9 ELSE sort_order END
WHERE upper(name) = 'POWER';

UPDATE public.committees
SET
  full_name = COALESCE(NULLIF(full_name, ''), 'Communications'),
  stat_label = COALESCE(NULLIF(stat_label, ''), 'Tracks'),
  tasks = CASE WHEN cardinality(tasks) = 0 THEN ARRAY[
    'Plan sessions on communication fundamentals',
    'Support hands-on networking activities',
    'Guide mini projects around signal applications'
  ] ELSE tasks END,
  sort_order = CASE WHEN sort_order = 0 THEN 10 ELSE sort_order END
WHERE upper(name) = 'COMM';

COMMIT;
