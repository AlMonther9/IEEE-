-- Add optional committee_id foreign key to public.events so events can be
-- associated with an organizing committee and filtered per committee on /events.
-- NULL represents a branch-wide / general IEEE SVU SB event.

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS committee_id uuid
    REFERENCES public.committees(id)
    ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_events_committee_id
  ON public.events (committee_id);

