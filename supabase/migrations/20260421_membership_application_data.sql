-- Store structured Team Registration responses (WhatsApp, governorate, academic level,
-- department, sub-track, experience level, motivation, LinkedIn, portfolio) on
-- public.membership_applications.

ALTER TABLE public.membership_applications
  ADD COLUMN IF NOT EXISTS application_data jsonb;

-- Ensure authenticated applicants can insert application_data alongside existing columns
GRANT INSERT (application_data) ON public.membership_applications TO authenticated;

