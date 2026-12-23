-- Upgrade public.committees with structured informational sections:
--   description           -> Brief intro explaining the committee's core role inside IEEE
--   what_we_do            -> Responsibilities, projects, and value added to the branch
--   who_can_join          -> Target students & suitable majors/faculties
--   what_you_learn        -> Technical & soft skills gained by members
--   activities_experience -> Examples of practical activities & hands-on experience
--   career_growth         -> Portfolio building & career growth opportunities

ALTER TABLE public.committees
  ADD COLUMN IF NOT EXISTS what_we_do text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS who_can_join text,
  ADD COLUMN IF NOT EXISTS what_you_learn text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS activities_experience text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS career_growth text;

-- Backfill existing tasks into what_we_do so existing committees keep their content
UPDATE public.committees
SET what_we_do = tasks
WHERE cardinality(what_we_do) = 0
  AND cardinality(tasks) > 0;

