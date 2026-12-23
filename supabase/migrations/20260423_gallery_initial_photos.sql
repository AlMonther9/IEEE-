-- Add initial IEEE SVU SB gallery photos hosted in /public/images/gallery/
-- (served via Vercel CDN with 0 MB Supabase Storage and 0 GB Supabase egress).

INSERT INTO public.gallery_items (
  title,
  caption,
  media_type,
  media_url,
  category,
  aspect_ratio,
  is_published,
  sort_order
)
SELECT
  'Dandara Al Ebdaa 2025–2026 — IEEE SVU SB',
  'IEEE SVU SB season 2025–2026 & Dandara Al Ebdaa celebration at Creativa Innovation Hub (ITIDA / TIEC).',
  'image',
  '/images/gallery/dandara-al-ebdaa-2025-2026-group.jpg',
  'Competitions',
  '4/3',
  true,
  1
WHERE NOT EXISTS (
  SELECT 1 FROM public.gallery_items
  WHERE media_url = '/images/gallery/dandara-al-ebdaa-2025-2026-group.jpg'
);

INSERT INTO public.gallery_items (
  title,
  caption,
  media_type,
  media_url,
  category,
  aspect_ratio,
  is_published,
  sort_order
)
SELECT
  'IEEE SVU SB Web Team at Creativa',
  'Behind-the-scenes group moment with the IEEE SVU SB Web Committee at Creativa Innovation Hub.',
  'image',
  '/images/gallery/web-team-creativa-moment.jpg',
  'Team',
  '16/9',
  true,
  2
WHERE NOT EXISTS (
  SELECT 1 FROM public.gallery_items
  WHERE media_url = '/images/gallery/web-team-creativa-moment.jpg'
);
