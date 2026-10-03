-- Stop users granting themselves a role.
--
-- "Users can update own profile" (migration 001) is `USING (auth.uid() = id)`.
-- RLS grants rows, not columns, so that policy also lets a signed-in user send
-- `PATCH /profiles?id=eq.<self>  { "role": "admin" }` with the public anon key.
-- Every admin/seller check in the schema reads profiles.role (see
-- current_user_role()), so that one call is a full privilege escalation.
--
-- As in migration 054, a policy cannot express "this column is not yours to
-- set", so it is enforced with a trigger. This is additive: no policy is
-- dropped or relaxed.
--
-- Who may change profiles.role after this migration:
--   * service role / SQL editor / auth triggers (no end-user JWT) — unrestricted.
--     Seller approval and rejection (app/admin/seller-applications/actions.ts),
--     the web OAuth callback and handle_new_user all run this way.
--   * an admin (their stored role is already 'admin') — unrestricted.
--   * any other signed-in user — only customer -> pending_seller on their own
--     row, which is the self-service "apply to sell" step used by the mobile
--     app (profileAuthService / sellerApplicationService). pending_seller
--     carries no privileges; becoming 'seller' still requires approval.
--   Everything else is silently pinned back to the stored value, so the other
--   columns in the same update (e.g. pending_seller_plan) still save.

CREATE OR REPLACE FUNCTION public.guard_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- No end-user identity: service role, SQL editor, GoTrue's signup trigger.
  -- 'anon' is excluded explicitly so this never depends on RLS alone to keep
  -- unauthenticated API calls out.
  IF auth.uid() IS NULL AND COALESCE(auth.role(), '') <> 'anon' THEN
    RETURN NEW;
  END IF;

  IF public.current_user_role() = 'admin' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- No INSERT policy exists for end users today; this keeps a future one
    -- from becoming a way to create a privileged profile.
    IF NEW.role NOT IN ('customer', 'pending_seller') THEN
      NEW.role := 'customer';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
     AND NOT (OLD.role = 'customer' AND NEW.role = 'pending_seller') THEN
    NEW.role := OLD.role;
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.guard_profile_role() IS
  'Pins profiles.role for end users (only customer -> pending_seller allowed). Admins and service role bypass.';

DROP TRIGGER IF EXISTS profiles_guard_role ON public.profiles;

CREATE TRIGGER profiles_guard_role
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_role();
