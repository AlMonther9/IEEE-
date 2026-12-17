-- ============================================================================
-- IEEE SVU SB — Reversible Development Seed Data
-- ============================================================================
-- Mirrors the repository's existing mock datasets (`data/committeeDetails.ts`,
-- `data/eventsData.ts`, `data/sponsorsData.ts`) using deterministic UUID ranges
-- so all seeded rows can be removed surgically before production using
-- `supabase/unseed.sql` without touching any real data or altering schema.
--
-- Deterministic Seed UUID Namespaces:
--   committees : 11111111-1111-4111-8111-000000000001 .. 000000000010
--   events     : 22222222-2222-4222-8222-000000000001 .. 000000000007
--   sponsors       : 33333333-3333-4333-8333-000000000001 .. 000000000014
--   partners       : 44444444-4444-4444-8444-000000000001 .. 000000000004
--   event_schedules: 55555555-5555-4555-8555-000000000001 .. 000000000006
--   event_speakers : 66666666-6666-4666-8666-000000000001 .. 000000000003
--
-- Idempotent: safe to re-run (`ON CONFLICT DO NOTHING`).
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Committees (10 rows from data/committeeDetails.ts)
--    Includes both accepting (true) and closed (false) committees for UI testing.
-- ----------------------------------------------------------------------------
INSERT INTO public.committees (id, name, description, accepting_members)
VALUES
  (
    '11111111-1111-4111-8111-000000000001',
    'PR',
    'The Public Relations committee manages external communications, partnerships, and brand representation. They ensure IEEE SVU SB maintains a positive public image and strong stakeholder ties.',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000002',
    'OC',
    'The Organizing Committee plans and orchestrates flagship events, balancing timelines, logistics, and team coordination end-to-end.',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000003',
    'Web',
    'The Web committee designs and ships digital products for IEEE SVU SB. They maintain platforms and improve performance continuously.',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000004',
    'HR',
    'The HR committee leads recruitment, onboarding, and member engagement. They support team culture and collaboration across committees.',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000005',
    'FR',
    'The Fundraising committee secures financial resources and sponsors to support branch activities and strategic initiatives.',
    false
  ),
  (
    '11111111-1111-4111-8111-000000000006',
    'SM',
    'The Social Media committee crafts platform strategy and content to strengthen visibility and community engagement.',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000007',
    'CIVIL',
    'The Civil committee drives technical learning tracks, workshops, and hands-on sessions for civil students and enthusiasts.',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000008',
    'MECH',
    'The Mechanical committee develops challenge-based programs focused on mechanical systems, design thinking, and prototyping.',
    true
  ),
  (
    '11111111-1111-4111-8111-000000000009',
    'POWER',
    'The Power committee focuses on energy systems, smart grids, and power applications through applied workshops and seminars.',
    false
  ),
  (
    '11111111-1111-4111-8111-000000000010',
    'COMM',
    'The Communications committee develops skills and projects around signal processing, networking, and communication systems.',
    true
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Events (7 published events from data/eventsData.ts)
--    Covers all 3 categories (workshop, competition, event), both Upcoming and
--    Past dates, capped capacity and unlimited capacity (NULL).
-- ----------------------------------------------------------------------------
INSERT INTO public.events (
  id,
  title,
  slug,
  description,
  category,
  cover_image_url,
  location,
  location_map_url,
  starts_at,
  ends_at,
  registration_deadline,
  capacity,
  status
)
VALUES
  (
    '22222222-2222-4222-8222-000000000001',
    'AI & Machine Learning Workshop',
    'ai-ml-workshop',
    'Dive deep into the world of Artificial Intelligence. This intensive workshop covers the fundamentals of neural networks, practical applications of ML, and hands-on coding sessions using Python and TensorFlow. Perfect for beginners and intermediate developers looking to expand their skillset.',
    'workshop',
    '/images/events/ai-ml-workshop.jpg',
    'Tech Hub, Room 301',
    'https://www.google.com/maps/search/?api=1&query=South+Valley+University+Faculty+of+Engineering+Qena',
    '2027-01-15T10:00:00+02:00',
    '2027-01-15T16:00:00+02:00',
    '2027-01-14T23:59:00+02:00',
    50,
    'published'
  ),
  (
    '22222222-2222-4222-8222-000000000002',
    'Hackathon 2027: Future Tech',
    'hackathon-future-tech',
    'A 48-hour flagship engineering hackathon where student teams build innovative software and hardware prototypes solving real-world campus and industry challenges, mentored by IEEE engineers.',
    'competition',
    '/images/events/hackathon.png',
    'Main Auditorium',
    'https://www.google.com/maps/search/?api=1&query=South+Valley+University+Qena+Egypt',
    '2027-02-05T09:00:00+02:00',
    '2027-02-07T18:00:00+02:00',
    '2027-02-01T23:59:00+02:00',
    120,
    'published'
  ),
  (
    '22222222-2222-4222-8222-000000000003',
    'UI/UX Design Sprint',
    'ui-ux-design-sprint',
    'An interactive hands-on design sprint covering user research, wireframing, Figma component systems, and usability testing for modern web and mobile products.',
    'workshop',
    '/images/events/ui-ux-workshop.jpg',
    'Design Studio',
    'https://www.google.com/maps/search/?api=1&query=Creativa+Innovation+Hub+Qena',
    '2027-01-25T11:00:00+02:00',
    '2027-01-25T15:00:00+02:00',
    '2027-01-24T23:59:00+02:00',
    40,
    'published'
  ),
  (
    '22222222-2222-4222-8222-000000000004',
    'Robotics Championship',
    'robotics-championship',
    'Autonomous line-following, maze-solving, and sumo robotics competition hosted at South Valley University Engineering Block. Compete with teams across Upper Egypt.',
    'competition',
    '/images/events/robotics-competition.jpg',
    'Engineering Block',
    'https://www.google.com/maps/search/?api=1&query=Faculty+of+Engineering+South+Valley+University',
    '2027-03-10T09:00:00+02:00',
    '2027-03-10T17:00:00+02:00',
    '2027-03-05T23:59:00+02:00',
    80,
    'published'
  ),
  (
    '22222222-2222-4222-8222-000000000005',
    'IEEE SVU Annual Tech Summit',
    'ieee-annual-tech-summit',
    'Our annual open community conference featuring keynote talks from industry leaders, panel discussions, technical showcases, and networking sessions for all engineering disciplines.',
    'event',
    '/event/EventCover.jpg',
    'SVU Conference Hall',
    'https://www.google.com/maps/search/?api=1&query=South+Valley+University+Conference+Hall+Qena',
    '2027-02-20T10:00:00+02:00',
    '2027-02-20T18:00:00+02:00',
    '2027-02-18T23:59:00+02:00',
    NULL,
    'published'
  ),
  (
    '22222222-2222-4222-8222-000000000006',
    'Web3 Development Bootcamp',
    'web3-development-bootcamp',
    'An introductory bootcamp exploring decentralized architectures, smart contract fundamentals, and frontend Web3 tooling.',
    'workshop',
    '/images/events/webthree-workshop.jpg',
    'Virtual Lab',
    NULL,
    '2026-10-20T10:00:00+02:00',
    '2026-10-20T16:00:00+02:00',
    '2026-10-18T23:59:00+02:00',
    60,
    'published'
  ),
  (
    '22222222-2222-4222-8222-000000000007',
    'Cybersecurity Awareness',
    'cybersecurity-awareness',
    'Practical session on OWASP Top 10 web vulnerabilities, password hygiene, network security fundamentals, and ethical hacking career paths.',
    'workshop',
    '/images/events/cybersecurity-awareness-workshop.jpg',
    'Seminar Hall A',
    'https://www.google.com/maps/search/?api=1&query=South+Valley+University+Qena',
    '2026-11-12T12:00:00+02:00',
    '2026-11-12T15:00:00+02:00',
    '2026-11-10T23:59:00+02:00',
    75,
    'published'
  )
ON CONFLICT (id) DO UPDATE
  SET location_map_url = EXCLUDED.location_map_url;

-- ----------------------------------------------------------------------------
-- 2b. Event Schedules & Speakers (sample items for AI & ML Workshop + Summit)
-- ----------------------------------------------------------------------------
INSERT INTO public.event_schedules (id, event_id, time_label, title, details, sort_order)
VALUES
  ('55555555-5555-4555-8555-000000000001', '22222222-2222-4222-8222-000000000001', '10:00 AM', 'Introduction to Neural Networks', 'Understanding the basics of neurons, layers, and activation functions.', 1),
  ('55555555-5555-4555-8555-000000000002', '22222222-2222-4222-8222-000000000001', '11:30 AM', 'Data Preprocessing', 'Techniques for cleaning and preparing data for ML models.', 2),
  ('55555555-5555-4555-8555-000000000003', '22222222-2222-4222-8222-000000000001', '01:00 PM', 'Lunch Break', 'Networking and refreshments.', 3),
  ('55555555-5555-4555-8555-000000000004', '22222222-2222-4222-8222-000000000001', '02:00 PM', 'Hands-on: Building a Classifier', 'Live coding session to build an image classifier using TensorFlow.', 4),
  ('55555555-5555-4555-8555-000000000005', '22222222-2222-4222-8222-000000000005', '10:00 AM', 'Opening Keynote & IEEE SVU Showcase', 'Welcome address and highlights from our technical committees.', 1),
  ('55555555-5555-4555-8555-000000000006', '22222222-2222-4222-8222-000000000005', '01:30 PM', 'Engineering Careers Panel', 'Q&A with industry engineers and IEEE alumni.', 2)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.event_speakers (id, event_id, name, role, avatar_url, sort_order)
VALUES
  ('66666666-6666-4666-8666-000000000001', '22222222-2222-4222-8222-000000000001', 'Dr. Sarah Chen', 'AI Research Scientist', '/event/speaker1.jpg', 1),
  ('66666666-6666-4666-8666-000000000002', '22222222-2222-4222-8222-000000000001', 'James Wilson', 'Senior ML Engineer', '/event/speaker2.jpg', 2),
  ('66666666-6666-4666-8666-000000000003', '22222222-2222-4222-8222-000000000005', 'Eng. Omar Hassan', 'IEEE Egypt Section Guest Speaker', '/event/speaker2.jpg', 1)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Sponsors (14 rows from data/sponsorsData.ts; premium -> platinum tier)
-- ----------------------------------------------------------------------------
INSERT INTO public.sponsors (id, name, logo_url, website_url, tier, is_active, sort_order)
VALUES
  -- Platinum (mapped to Premium Partners in UI)
  ('33333333-3333-4333-8333-000000000001', 'Comma Learning Solutions', '/sposnors/sponsor-premium-1.png', NULL, 'platinum', true, 1),
  ('33333333-3333-4333-8333-000000000002', 'IDEA Academy', '/sposnors/sponsor-premium-2.png', NULL, 'platinum', true, 2),
  ('33333333-3333-4333-8333-000000000003', 'ECOM', '/sposnors/sponsor-premium-3.png', NULL, 'platinum', true, 3),
  ('33333333-3333-4333-8333-000000000004', 'Makers', '/sposnors/sponsor-premium-4.png', NULL, 'platinum', true, 4),
  -- Gold
  ('33333333-3333-4333-8333-000000000005', 'ITC', '/sposnors/sponsor-gold-1.png', NULL, 'gold', true, 5),
  ('33333333-3333-4333-8333-000000000006', 'Eduvate', '/sposnors/sponsor-gold-2.png', NULL, 'gold', true, 6),
  ('33333333-3333-4333-8333-000000000007', 'Comma', '/sposnors/sponsor-gold-3.png', NULL, 'gold', true, 7),
  ('33333333-3333-4333-8333-000000000008', 'AES', '/sposnors/sponsor-gold-4.png', NULL, 'gold', true, 8),
  ('33333333-3333-4333-8333-000000000009', 'Al-Bait', '/sposnors/sponsor-gold-5.png', NULL, 'gold', true, 9),
  -- Silver
  ('33333333-3333-4333-8333-000000000010', 'ITC', '/sposnors/sponsor-silver-1.png', NULL, 'silver', true, 10),
  ('33333333-3333-4333-8333-000000000011', 'Eduvate', '/sposnors/sponsor-silver-2.png', NULL, 'silver', true, 11),
  ('33333333-3333-4333-8333-000000000012', 'Comma', '/sposnors/sponsor-silver-3.png', NULL, 'silver', true, 12),
  ('33333333-3333-4333-8333-000000000013', 'AES', '/sposnors/sponsor-silver-4.png', NULL, 'silver', true, 13),
  ('33333333-3333-4333-8333-000000000014', 'Al-Bait', '/sposnors/sponsor-silver-5.png', NULL, 'silver', true, 14)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4. Partners (4 rows from data/sponsorsData.ts)
-- ----------------------------------------------------------------------------
INSERT INTO public.partners (id, name, logo_url, website_url, is_active, sort_order)
VALUES
  ('44444444-4444-4444-8444-000000000001', 'IEEE', '/sposnors/partner-1.png', 'https://www.ieee.org', true, 1),
  ('44444444-4444-4444-8444-000000000002', 'Creativa', '/sposnors/partner-2.png', 'https://creativa.gov.eg', true, 2),
  ('44444444-4444-4444-8444-000000000003', 'ITIDA', '/sposnors/partner-3.png', 'https://itida.gov.eg', true, 3),
  ('44444444-4444-4444-8444-000000000004', 'IEEE Benha University', '/sposnors/partner-4.png', NULL, true, 4)
ON CONFLICT (id) DO NOTHING;

COMMIT;

