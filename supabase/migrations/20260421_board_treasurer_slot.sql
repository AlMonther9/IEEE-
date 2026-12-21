-- Allow 'treasurer' as a canonical executive board seat on public.board_leaders.slot_key.

ALTER TABLE public.board_leaders
  DROP CONSTRAINT IF EXISTS board_leaders_slot_key_check;

ALTER TABLE public.board_leaders
  ADD CONSTRAINT board_leaders_slot_key_check
    CHECK (
      slot_key IS NULL OR slot_key IN (
        'chairman',
        'vice_technical',
        'vice_non_technical',
        'web_master',
        'secretary',
        'treasurer'
      )
    );

