-- Fix anonymous / logged-out public reads on `board_leaders` and `about_milestones`.
--
-- Root cause:
-- The original public SELECT policies evaluated `is_active = true OR public.is_admin()`.
-- Because the `anon` role does not have EXECUTE privilege on `public.is_admin()`,
-- PostgreSQL rejected every logged-out query during planning with:
--   "permission denied for function is_admin"
-- As a result, logged-out visitors (e.g. on mobile) received an empty officers list
-- and fell back to placeholder initials instead of the real Executive Board names & photos.
--
-- Admins still see inactive rows via the existing `Admins can manage ...` (FOR ALL TO authenticated)
-- policies, so the public SELECT policies only need `USING (is_active = true)`.

DROP POLICY IF EXISTS "Public can read active board leaders" ON public.board_leaders;
CREATE POLICY "Public can read active board leaders"
  ON public.board_leaders
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Public can read active milestones" ON public.about_milestones;
CREATE POLICY "Public can read active milestones"
  ON public.about_milestones
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

