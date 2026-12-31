-- Online Event Protected Meeting Links & Active Notification Delivery
--
-- Security model:
-- 1. `public.events.is_online` is publicly readable so visitors know an event is online,
--    without ever exposing the private meeting link.
-- 2. `public.event_meeting_links` stores the actual meeting URL, platform, and passcode/notes
--    behind strict Row Level Security:
--      - `anon` has ZERO access.
--      - `authenticated` can SELECT ONLY if they are branch staff (`is_staff()`) OR have an
--        active (`status <> 'cancelled'`) registration in `public.event_registrations`.
--      - Only Admins (`is_admin()`) can INSERT / UPDATE / DELETE meeting links.
-- 3. Automatic active notification delivery via `public.push_notification`:
--      - Trigger A: When a user registers for an online event, they immediately receive an
--        in-app notification containing the meeting link (or confirmation if link is TBA).
--      - Trigger B: When an admin adds or updates a meeting link, ALL currently registered
--        attendees immediately receive an in-app notification with the active link.

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS is_online boolean NOT NULL DEFAULT false;

-- Backfill any existing events whose location already mentions Online / Zoom / Meet
UPDATE public.events
SET is_online = true
WHERE is_online = false
  AND location ~* '(online|zoom|meet\.google|teams\.microsoft|webinar)';

CREATE TABLE IF NOT EXISTS public.event_meeting_links (
  event_id uuid PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
  meeting_url text NOT NULL,
  meeting_platform text,
  meeting_notes text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_meeting_links ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.event_meeting_links FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_meeting_links TO authenticated;

DROP POLICY IF EXISTS "Registered attendees and staff can read meeting links" ON public.event_meeting_links;
CREATE POLICY "Registered attendees and staff can read meeting links"
  ON public.event_meeting_links
  FOR SELECT
  TO authenticated
  USING (
    (SELECT public.is_staff())
    OR EXISTS (
      SELECT 1
      FROM public.event_registrations r
      WHERE r.event_id = event_meeting_links.event_id
        AND r.user_id = (SELECT auth.uid())
        AND r.status <> 'cancelled'
    )
  );

DROP POLICY IF EXISTS "Admins can manage meeting links" ON public.event_meeting_links;
CREATE POLICY "Admins can manage meeting links"
  ON public.event_meeting_links
  FOR ALL
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

-- ── Trigger A: Notify newly registered user with online event meeting link ───
CREATE OR REPLACE FUNCTION public.notify_online_event_registration()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_event record;
  v_link record;
  v_platform text;
  v_body text;
  v_event_url text;
BEGIN
  IF NEW.status = 'cancelled' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status <> 'cancelled' THEN
    RETURN NEW;
  END IF;

  SELECT id, title, slug, is_online
  INTO v_event
  FROM public.events
  WHERE id = NEW.event_id;

  IF NOT FOUND OR NOT COALESCE(v_event.is_online, false) THEN
    RETURN NEW;
  END IF;

  v_event_url := '/events/' || COALESCE(NULLIF(trim(v_event.slug), ''), v_event.id::text);

  SELECT meeting_url, meeting_platform, meeting_notes
  INTO v_link
  FROM public.event_meeting_links
  WHERE event_id = NEW.event_id;

  IF FOUND AND NULLIF(trim(COALESCE(v_link.meeting_url, '')), '') IS NOT NULL THEN
    v_platform := COALESCE(NULLIF(trim(v_link.meeting_platform), ''), 'Online Meeting');
    v_body := 'You are registered for ' || v_event.title || '! Join via ' || v_platform || ': ' || trim(v_link.meeting_url);
    IF NULLIF(trim(COALESCE(v_link.meeting_notes, '')), '') IS NOT NULL THEN
      v_body := v_body || E'\n' || trim(v_link.meeting_notes);
    END IF;

    PERFORM public.push_notification(
      ARRAY[NEW.user_id],
      'Meeting Link Ready: ' || v_event.title,
      v_body,
      trim(v_link.meeting_url)
    );
  ELSE
    PERFORM public.push_notification(
      ARRAY[NEW.user_id],
      'Registered: ' || v_event.title,
      'Your spot is confirmed! The online meeting link will be sent directly to your notifications as soon as it is published.',
      v_event_url
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_online_event_registration ON public.event_registrations;
CREATE TRIGGER trg_notify_online_event_registration
  AFTER INSERT OR UPDATE OF status ON public.event_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_online_event_registration();

-- ── Trigger B: Actively push meeting link to all registered attendees when added/updated ─
CREATE OR REPLACE FUNCTION public.notify_meeting_link_published()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_event record;
  v_user_ids uuid[];
  v_platform text;
  v_title text;
  v_body text;
BEGIN
  IF NULLIF(trim(COALESCE(NEW.meeting_url, '')), '') IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE'
     AND trim(COALESCE(NEW.meeting_url, '')) = trim(COALESCE(OLD.meeting_url, ''))
     AND trim(COALESCE(NEW.meeting_notes, '')) = trim(COALESCE(OLD.meeting_notes, ''))
     AND trim(COALESCE(NEW.meeting_platform, '')) = trim(COALESCE(OLD.meeting_platform, '')) THEN
    RETURN NEW;
  END IF;

  SELECT id, title, is_online
  INTO v_event
  FROM public.events
  WHERE id = NEW.event_id;

  IF NOT FOUND OR NOT COALESCE(v_event.is_online, false) THEN
    RETURN NEW;
  END IF;

  SELECT array_agg(DISTINCT r.user_id)
  INTO v_user_ids
  FROM public.event_registrations r
  WHERE r.event_id = NEW.event_id
    AND r.status <> 'cancelled';

  IF COALESCE(array_length(v_user_ids, 1), 0) = 0 THEN
    RETURN NEW;
  END IF;

  v_platform := COALESCE(NULLIF(trim(NEW.meeting_platform), ''), 'Online Meeting');
  v_title := CASE
    WHEN TG_OP = 'UPDATE' AND NULLIF(trim(COALESCE(OLD.meeting_url, '')), '') IS NOT NULL
      THEN 'Meeting Link Updated: ' || v_event.title
    ELSE 'Meeting Link Ready: ' || v_event.title
  END;

  v_body := 'Join ' || v_event.title || ' via ' || v_platform || ': ' || trim(NEW.meeting_url);
  IF NULLIF(trim(COALESCE(NEW.meeting_notes, '')), '') IS NOT NULL THEN
    v_body := v_body || E'\n' || trim(NEW.meeting_notes);
  END IF;

  PERFORM public.push_notification(
    v_user_ids,
    v_title,
    v_body,
    trim(NEW.meeting_url)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_meeting_link_published ON public.event_meeting_links;
CREATE TRIGGER trg_notify_meeting_link_published
  AFTER INSERT OR UPDATE OF meeting_url, meeting_platform, meeting_notes ON public.event_meeting_links
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_meeting_link_published();

