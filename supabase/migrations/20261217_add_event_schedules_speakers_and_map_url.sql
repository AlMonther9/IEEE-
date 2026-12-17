-- ============================================================================
-- Migration: Add Google Maps URL to events + event_schedules & event_speakers
-- ============================================================================
-- Run this in Supabase Dashboard -> SQL Editor.
-- Matches existing RLS conventions (public read for published events only,
-- staff read all, admin full write) and triggers (`set_updated_at`).
-- ============================================================================

BEGIN;

-- 1. Add Google Maps URL column to public.events
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS location_map_url text;

ALTER TABLE public.events
  DROP CONSTRAINT IF EXISTS events_location_map_url_check;

ALTER TABLE public.events
  ADD CONSTRAINT events_location_map_url_check
  CHECK (location_map_url IS NULL OR location_map_url ~ '^https?://');

-- 2. Create public.event_schedules table
CREATE TABLE IF NOT EXISTS public.event_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  time_label text NOT NULL,
  title text NOT NULL,
  details text,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS event_schedules_event_order_idx
  ON public.event_schedules (event_id, sort_order);

DROP TRIGGER IF EXISTS trg_event_schedules_updated ON public.event_schedules;
CREATE TRIGGER trg_event_schedules_updated
  BEFORE UPDATE ON public.event_schedules
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.event_schedules ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.event_schedules FROM PUBLIC;
GRANT SELECT ON public.event_schedules TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_schedules TO authenticated;

DROP POLICY IF EXISTS event_schedules_public_read ON public.event_schedules;
CREATE POLICY event_schedules_public_read
  ON public.event_schedules
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_schedules.event_id
        AND e.status = 'published'
    )
  );

DROP POLICY IF EXISTS event_schedules_staff_read ON public.event_schedules;
CREATE POLICY event_schedules_staff_read
  ON public.event_schedules
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_staff()));

DROP POLICY IF EXISTS event_schedules_admin_write ON public.event_schedules;
CREATE POLICY event_schedules_admin_write
  ON public.event_schedules
  FOR ALL
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

-- 3. Create public.event_speakers table
CREATE TABLE IF NOT EXISTS public.event_speakers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL,
  role text NOT NULL,
  bio text,
  avatar_url text,
  linkedin_url text CHECK (linkedin_url IS NULL OR linkedin_url ~ '^https?://'),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS event_speakers_event_order_idx
  ON public.event_speakers (event_id, sort_order);

DROP TRIGGER IF EXISTS trg_event_speakers_updated ON public.event_speakers;
CREATE TRIGGER trg_event_speakers_updated
  BEFORE UPDATE ON public.event_speakers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.event_speakers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.event_speakers FROM PUBLIC;
GRANT SELECT ON public.event_speakers TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_speakers TO authenticated;

DROP POLICY IF EXISTS event_speakers_public_read ON public.event_speakers;
CREATE POLICY event_speakers_public_read
  ON public.event_speakers
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_speakers.event_id
        AND e.status = 'published'
    )
  );

DROP POLICY IF EXISTS event_speakers_staff_read ON public.event_speakers;
CREATE POLICY event_speakers_staff_read
  ON public.event_speakers
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_staff()));

DROP POLICY IF EXISTS event_speakers_admin_write ON public.event_speakers;
CREATE POLICY event_speakers_admin_write
  ON public.event_speakers
  FOR ALL
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

COMMIT;

