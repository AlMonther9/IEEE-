-- 1. Add attendee registration details (phone, national ID, preferred certificate name)
--    to public.event_registrations so event check-in and certificate issuance have
--    accurate attendee information.

ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS national_id text,
  ADD COLUMN IF NOT EXISTS certificate_name text;

-- Ensure authenticated users can insert these new columns when registering.
GRANT SELECT ON public.event_registrations TO authenticated;
GRANT INSERT (event_id, user_id, status, phone, national_id, certificate_name)
  ON public.event_registrations TO authenticated;

-- 2. Persist optional phone number provided during signup into public.profiles.phone.
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_name text := btrim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  v_role public.app_role := case
    when lower(new.email) in (
      'ahlammagdy52@gmail.com',
      'rehabadam211@gmail.com',
      'almonther.art@gmail.com'
    ) then 'super_admin'::public.app_role
    else 'user'::public.app_role
  end;
begin
  if char_length(v_name) < 2 then
    v_name := coalesce(nullif(split_part(new.email, '@', 1), ''), 'New user');
  end if;
  if char_length(v_name) < 2 then v_name := 'New user'; end if;
  insert into public.profiles (id, email, full_name, phone, university, faculty, role)
  values (new.id, new.email, left(v_name, 120),
          left(nullif(btrim(new.raw_user_meta_data ->> 'phone'), ''), 30),
          left(nullif(btrim(new.raw_user_meta_data ->> 'university'), ''), 150),
          left(nullif(btrim(new.raw_user_meta_data ->> 'faculty'), ''), 150),
          v_role)
  on conflict (id) do nothing;
  return new;
end $function$;
