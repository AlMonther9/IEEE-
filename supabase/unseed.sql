-- ============================================================================
-- IEEE SVU SB — Production Cleanup Script (Removes ONLY Seeded Mock Data)
-- ============================================================================
-- Run this in Supabase SQL Editor before launching to production.
-- Deletes ONLY rows created by `supabase/seed.sql` (matched by their
-- deterministic seed UUID prefixes) and any test child rows pointing to them.
-- Any real committees, events, sponsors, partners, or users are untouched.
-- ============================================================================

BEGIN;

-- 1. Remove any seeded schedules/speakers & test certificates tied to seeded events
DELETE FROM public.event_schedules
WHERE id::text LIKE '55555555-5555-4555-8555-0000000000%'
   OR event_id::text LIKE '22222222-2222-4222-8222-0000000000%';

DELETE FROM public.event_speakers
WHERE id::text LIKE '66666666-6666-4666-8666-0000000000%'
   OR event_id::text LIKE '22222222-2222-4222-8222-0000000000%';

DELETE FROM public.certificates
WHERE event_id::text LIKE '22222222-2222-4222-8222-0000000000%';

-- 2. Remove seeded events (cascades test event_registrations & event_attendance)
DELETE FROM public.events
WHERE id::text LIKE '22222222-2222-4222-8222-0000000000%';

-- 3. Remove any test applications/announcements tied to seeded committees (FK RESTRICT)
DELETE FROM public.membership_applications
WHERE committee_id::text LIKE '11111111-1111-4111-8111-0000000000%';

DELETE FROM public.internal_announcements
WHERE committee_id::text LIKE '11111111-1111-4111-8111-0000000000%';

-- 4. Remove seeded committees (sets NULL on any profiles/members referencing them)
DELETE FROM public.committees
WHERE id::text LIKE '11111111-1111-4111-8111-0000000000%';

-- 5. Remove seeded sponsors
DELETE FROM public.sponsors
WHERE id::text LIKE '33333333-3333-4333-8333-0000000000%';

-- 6. Remove seeded partners
DELETE FROM public.partners
WHERE id::text LIKE '44444444-4444-4444-8444-0000000000%';

COMMIT;

