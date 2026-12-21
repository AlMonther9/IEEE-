-- ============================================================================
-- IEEE SVU SB — About Us CMS Schema (Dynamic Page Copy, Board & Committees)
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
  hero_badge text NOT NULL DEFAULT 'Established 2020',
  hero_title_prefix text NOT NULL DEFAULT 'Empowering Future',
  hero_title_highlight text NOT NULL DEFAULT 'Engineers',
  hero_title_suffix text NOT NULL DEFAULT 'Through Technology',
  hero_description text NOT NULL DEFAULT 'IEEE SVU Student Branch is a dynamic student community that promotes technical learning, innovation, and professional growth. The branch provides students with opportunities to develop technical skills, engage in hands-on projects, and connect with the global IEEE network, preparing them to become future technology leaders.',
  mission_title text NOT NULL DEFAULT 'Our Mission',
  mission_description text NOT NULL DEFAULT 'To support students in developing technical and professional skills through workshops, projects, and community engagement, while fostering innovation and collaboration in line with IEEE values.',
  vision_title text NOT NULL DEFAULT 'Our Vision',
  vision_description text NOT NULL DEFAULT 'To be a leading student community that inspires innovation, empowers future engineers, and contributes to technological advancement locally and globally.',
  architecture_title text NOT NULL DEFAULT 'Organizational Architecture',
  architecture_subtitle text NOT NULL DEFAULT 'The neural network powering our leadership and execution committees',
  cta_title_line1 text NOT NULL DEFAULT 'Join the Network.',
  cta_title_line2 text NOT NULL DEFAULT 'Be Part of the Architecture',
  cta_description text NOT NULL DEFAULT 'Join a community of innovation, leaders, and dreamers. Your journey into the future of engineering starts with a single click.',
  cta_button_label text NOT NULL DEFAULT 'JOIN THE TEAM',
  cta_button_href text NOT NULL DEFAULT '/join',
  cta_background_url text DEFAULT '/about/about-cta-section.jpg',
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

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
-- 2. Executive Board Leaders (`public.board_leaders`)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.board_leaders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  role_title text NOT NULL,
  tier text NOT NULL DEFAULT 'executive' CHECK (tier IN ('chairman', 'executive')),
  avatar_url text,
  linkedin_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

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
-- 3. Enrich `public.committees` with About Us Drawer & Display Fields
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

-- Backfill existing IEEE SVU committees cleanly only where new fields are blank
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

