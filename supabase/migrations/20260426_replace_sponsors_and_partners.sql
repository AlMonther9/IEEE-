-- Replace seeded placeholder sponsors and partners with official IEEE SVU SB
-- partner and sponsor logos stored in `/public/images/sponsors/*` (keeping Creativa & ITIDA),
-- populated with verified official organization links.

BEGIN;

-- 1. Replace Industry Sponsors (8 official brands: 4 Platinum, 4 Gold)
DELETE FROM public.sponsors;

INSERT INTO public.sponsors (name, tier, logo_url, website_url, sort_order, is_active)
VALUES
  ('Dandara Al Ebdaa', 'platinum', '/images/sponsors/dandara.png', NULL, 1, true),
  ('Saveto Construction Materials', 'platinum', '/images/sponsors/saveto.webp', 'https://www.saveto.com/eg', 2, true),
  ('Comma Learning Solutions', 'platinum', '/images/sponsors/comma.png', 'https://eg.linkedin.com/company/commalearning', 3, true),
  ('Makers Electronics', 'platinum', '/images/sponsors/makers.jpeg', 'https://makerselectronics.com/', 4, true),
  ('EV Eduvate', 'gold', '/images/sponsors/eduvate.jpeg', 'https://eduvate-eg.com/', 5, true),
  ('Maker Faire', 'gold', '/images/sponsors/maker-faire.jpeg', 'https://makerfaire.com', 6, true),
  ('Jumpers Electronics', 'gold', '/images/sponsors/jumper.webp', 'https://www.jumper-electronics.com/en', 7, true),
  ('Workin', 'gold', '/images/sponsors/workin.jpeg', 'https://www.facebook.com/WorkinQena', 8, true);

-- 2. Replace Partners & Academic Affiliations (16 official partners, keeping Creativa & ITIDA)
DELETE FROM public.partners;

INSERT INTO public.partners (name, logo_url, website_url, sort_order, is_active)
VALUES
  ('IEEE Egypt Section', '/images/sponsors/ieee-egypt-section.png', 'https://ieee.org.eg', 1, true),
  ('IEEE SAC Egypt', '/images/sponsors/ieee-sac-egypt.png', 'https://ieee.org.eg', 2, true),
  ('IEEEXtreme', '/images/sponsors/ieeextreme.jpeg', 'https://ieeextreme.org', 3, true),
  ('Creativa', '/sposnors/partner-2.png', 'https://creativa.gov.eg', 4, true),
  ('ITIDA', '/sposnors/partner-3.png', 'https://itida.gov.eg', 5, true),
  ('TIEC', '/images/sponsors/tiec.jpeg', 'https://tiec.gov.eg', 6, true),
  ('NREA', '/images/sponsors/nrea.png', 'https://nrea.gov.eg', 7, true),
  ('Misr El-Kheir – GESR', '/images/sponsors/misr-el-kheir-gesr.png', 'https://misrelkheir.org', 8, true),
  ('TICO Benha University', '/images/sponsors/tico-benha.png', 'https://tico.bu.edu.eg/', 9, true),
  ('IEEE Aswan SB', '/images/sponsors/ieee-aswan-sb.jpeg', NULL, 10, true),
  ('IEEE Benha University SB', '/images/sponsors/ieee-benha-sb.png', NULL, 11, true),
  ('IEEE E-JUST SB', '/images/sponsors/ieee-ejust-sb.jpeg', NULL, 12, true),
  ('AAPG SVU', '/images/sponsors/aapg-svu.jpeg', NULL, 13, true),
  ('EPSF SVU', '/images/sponsors/epsf-svu.jpeg', NULL, 14, true),
  ('IVSA Egypt', '/images/sponsors/ivsa-egypt.jpeg', NULL, 15, true),
  ('SVU Formula Team', '/images/sponsors/svu-formula-team.jpeg', NULL, 16, true);

COMMIT;
