-- User-generated content safety (App Store Guideline 1.2).
--
-- Buyers write reviews and sellers publish listings and store pages, so every
-- user must be able to report content and block abusive users.
--
--   content_reports  one row per (reporter, target). Admins triage it in
--                    /admin/reports and act on the target (reject the review,
--                    deactivate the product or store).
--   user_blocks      a viewer hides every review written by a blocked user.
--                    Blocking also files a report so admins see the abuse.

CREATE TABLE IF NOT EXISTS public.content_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('review', 'product', 'store')),
  target_id UUID NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('spam', 'abusive', 'misleading', 'other')),
  details TEXT CHECK (details IS NULL OR char_length(details) <= 1000),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'actioned', 'dismissed')),
  resolved_by UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (reporter_id, target_type, target_id)
);

CREATE INDEX IF NOT EXISTS idx_content_reports_status_created
  ON public.content_reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_reports_target
  ON public.content_reports (target_type, target_id);

ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can file reports" ON public.content_reports;
CREATE POLICY "Users can file reports"
  ON public.content_reports FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND reporter_id = auth.uid()
    AND status = 'open'
    AND resolved_by IS NULL
    AND resolved_at IS NULL
  );

DROP POLICY IF EXISTS "Users can view own reports" ON public.content_reports;
CREATE POLICY "Users can view own reports"
  ON public.content_reports FOR SELECT
  USING (reporter_id = auth.uid() OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can update reports" ON public.content_reports;
CREATE POLICY "Admins can update reports"
  ON public.content_reports FOR UPDATE
  USING (public.current_user_role() = 'admin')
  WITH CHECK (public.current_user_role() = 'admin');

CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own blocks" ON public.user_blocks;
CREATE POLICY "Users manage own blocks"
  ON public.user_blocks FOR ALL
  USING (blocker_id = auth.uid())
  WITH CHECK (blocker_id = auth.uid());

GRANT SELECT, INSERT ON public.content_reports TO authenticated;
GRANT UPDATE (status, resolved_by, resolved_at) ON public.content_reports TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;

CREATE OR REPLACE FUNCTION public.notify_admins_content_report()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, title, body, data)
  SELECT p.id,
         'content_report',
         'New content report',
         'A ' || NEW.target_type || ' was reported (' || NEW.reason || '). Review it in Admin > Reports.',
         jsonb_build_object('reportId', NEW.id, 'targetType', NEW.target_type, 'targetId', NEW.target_id)
  FROM public.profiles p
  WHERE p.role = 'admin';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS content_reports_notify_admins ON public.content_reports;
CREATE TRIGGER content_reports_notify_admins
  AFTER INSERT ON public.content_reports
  FOR EACH ROW EXECUTE FUNCTION public.notify_admins_content_report();

-- Keep admin removals from being undone by the content owner. RLS grants rows,
-- not columns (same reasoning as migrations 054 and 057), so status is pinned
-- with triggers. Service role, SQL editor and admins are unrestricted.

CREATE OR REPLACE FUNCTION public.guard_review_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL AND COALESCE(auth.role(), '') <> 'anon' THEN
    RETURN NEW;
  END IF;
  IF public.current_user_role() = 'admin' THEN
    RETURN NEW;
  END IF;
  -- Authors may only send an edited review back to moderation.
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'pending' THEN
    NEW.status := OLD.status;
  END IF;
  -- A rejected review stays rejected even if its author edits it.
  IF OLD.status = 'rejected' THEN
    NEW.status := 'rejected';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reviews_guard_status ON public.reviews;
CREATE TRIGGER reviews_guard_status
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.guard_review_status();

CREATE OR REPLACE FUNCTION public.guard_review_insert_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL AND COALESCE(auth.role(), '') <> 'anon' THEN
    RETURN NEW;
  END IF;
  IF public.current_user_role() <> 'admin' THEN
    NEW.status := 'pending';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reviews_guard_insert_status ON public.reviews;
CREATE TRIGGER reviews_guard_insert_status
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.guard_review_insert_status();

CREATE OR REPLACE FUNCTION public.guard_store_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL AND COALESCE(auth.role(), '') <> 'anon' THEN
    RETURN NEW;
  END IF;
  IF public.current_user_role() <> 'admin' THEN
    NEW.status := OLD.status;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS stores_guard_status ON public.stores;
CREATE TRIGGER stores_guard_status
  BEFORE UPDATE ON public.stores
  FOR EACH ROW EXECUTE FUNCTION public.guard_store_status();
