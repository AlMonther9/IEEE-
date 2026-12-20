-- ============================================================================
-- Migration: Add public.sponsor_applications table for "Become a Sponsor" flow
-- ============================================================================
-- Run this in Supabase Dashboard -> SQL Editor.
-- Matches existing RLS conventions (public/anon INSERT on safe columns only,
-- Admin & Super Admin full read/write, `set_updated_at` trigger).
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.sponsor_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL CHECK (length(trim(company_name)) >= 2),
  industry_field text NOT NULL CHECK (length(trim(industry_field)) >= 2),
  headquarters text,
  company_description text,
  sponsorship_offer text,
  expected_benefits text,
  contact_name text NOT NULL CHECK (length(trim(contact_name)) >= 2),
  contact_email text NOT NULL CHECK (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_phone text,
  logo_url text CHECK (logo_url IS NULL OR logo_url ~ '^https?://'),
  brand_guidelines_url text CHECK (brand_guidelines_url IS NULL OR brand_guidelines_url ~ '^https?://'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  review_notes text,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  sponsor_id uuid REFERENCES public.sponsors(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sponsor_applications_status_created_idx
  ON public.sponsor_applications (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_sponsor_applications_updated ON public.sponsor_applications;
CREATE TRIGGER trg_sponsor_applications_updated
  BEFORE UPDATE ON public.sponsor_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.sponsor_applications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.sponsor_applications FROM PUBLIC;

-- Public & signed-in visitors can only submit safe application fields (never status/review fields)
GRANT INSERT (
  company_name,
  industry_field,
  headquarters,
  company_description,
  sponsorship_offer,
  expected_benefits,
  contact_name,
  contact_email,
  contact_phone,
  logo_url,
  brand_guidelines_url
) ON public.sponsor_applications TO anon, authenticated;

-- Admins & Super Admins get full table access (enforced via RLS policies below)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sponsor_applications TO authenticated;

DROP POLICY IF EXISTS sponsor_applications_public_submit ON public.sponsor_applications;
CREATE POLICY sponsor_applications_public_submit
  ON public.sponsor_applications
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'pending'
    AND reviewed_by IS NULL
    AND review_notes IS NULL
    AND sponsor_id IS NULL
  );

DROP POLICY IF EXISTS sponsor_applications_admin_all ON public.sponsor_applications;
CREATE POLICY sponsor_applications_admin_all
  ON public.sponsor_applications
  FOR ALL
  TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

COMMIT;

