-- Add Head & Vice Head leadership profile fields to public.committees so the
-- Organizational Architecture chart can display real profile photos (PFPs),
-- names, and LinkedIn profiles for every committee's Head and Vice Head.

ALTER TABLE public.committees
  ADD COLUMN IF NOT EXISTS head_name text,
  ADD COLUMN IF NOT EXISTS head_avatar_url text,
  ADD COLUMN IF NOT EXISTS head_linkedin_url text,
  ADD COLUMN IF NOT EXISTS vice_name text,
  ADD COLUMN IF NOT EXISTS vice_avatar_url text,
  ADD COLUMN IF NOT EXISTS vice_linkedin_url text;

