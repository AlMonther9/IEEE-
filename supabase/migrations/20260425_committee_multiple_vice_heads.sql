-- Support multiple Vice Heads per committee via `vice_heads` JSONB array
-- while keeping legacy `vice_name` / `vice_avatar_url` / `vice_linkedin_url`
-- columns synced with the first Vice Head for backward compatibility.

ALTER TABLE public.committees
  ADD COLUMN IF NOT EXISTS vice_heads jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Backfill existing single Vice Head values into `vice_heads`
UPDATE public.committees
SET vice_heads = jsonb_build_array(
  jsonb_build_object(
    'name', COALESCE(NULLIF(trim(vice_name), ''), ''),
    'avatar_url', NULLIF(trim(COALESCE(vice_avatar_url, '')), ''),
    'linkedin_url', NULLIF(trim(COALESCE(vice_linkedin_url, '')), '')
  )
)
WHERE jsonb_array_length(vice_heads) = 0
  AND (
    NULLIF(trim(COALESCE(vice_name, '')), '') IS NOT NULL
    OR NULLIF(trim(COALESCE(vice_avatar_url, '')), '') IS NOT NULL
    OR NULLIF(trim(COALESCE(vice_linkedin_url, '')), '') IS NOT NULL
  );

