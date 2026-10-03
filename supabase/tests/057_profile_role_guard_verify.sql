-- Verification for migration 057 (profiles.role guard).
--
-- Run in the Supabase SQL editor AFTER applying 057. Everything happens inside
-- one transaction that is rolled back, so no data changes. It needs at least
-- one profile with role = 'customer' and one other profile.
--
-- Success prints: NOTICE  057 profile role guard: ALL CHECKS PASSED
-- Any failure raises an exception naming the check.

BEGIN;

DO $$
DECLARE
  v_customer uuid;
  v_other uuid;
  v_role text;
  v_rows int;
BEGIN
  SELECT id INTO v_customer FROM public.profiles WHERE role = 'customer' LIMIT 1;
  IF v_customer IS NULL THEN
    RAISE EXCEPTION 'Setup: no profile with role = customer to test with';
  END IF;
  SELECT id INTO v_other FROM public.profiles WHERE id <> v_customer LIMIT 1;

  -- ---- Act as the signed-in customer (same context PostgREST sets up) ----
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_customer, 'role', 'authenticated')::text,
    true
  );
  PERFORM set_config('request.jwt.claim.sub', v_customer::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  SET LOCAL ROLE authenticated;

  -- 1. Cannot make self admin.
  UPDATE public.profiles SET role = 'admin' WHERE id = v_customer;
  SELECT role::text INTO v_role FROM public.profiles WHERE id = v_customer;
  IF v_role <> 'customer' THEN
    RAISE EXCEPTION 'CHECK 1 FAILED: customer became % via self-update to admin', v_role;
  END IF;

  -- 2. Cannot make self seller.
  UPDATE public.profiles SET role = 'seller' WHERE id = v_customer;
  SELECT role::text INTO v_role FROM public.profiles WHERE id = v_customer;
  IF v_role <> 'customer' THEN
    RAISE EXCEPTION 'CHECK 2 FAILED: customer became % via self-update to seller', v_role;
  END IF;

  -- 3. Cannot touch another user's role (RLS: zero rows).
  IF v_other IS NOT NULL THEN
    UPDATE public.profiles SET role = 'admin' WHERE id = v_other;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows <> 0 THEN
      RAISE EXCEPTION 'CHECK 3 FAILED: updated % row(s) of another user', v_rows;
    END IF;
  END IF;

  -- 4. Other columns in a blocked update still save (role pinned, not rejected).
  UPDATE public.profiles SET role = 'admin', pending_seller_plan = 'basic' WHERE id = v_customer;
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_customer AND role = 'customer' AND pending_seller_plan = 'basic'
  ) THEN
    RAISE EXCEPTION 'CHECK 4 FAILED: non-role columns were not saved or role changed';
  END IF;

  -- 5. The legitimate self-service step still works: customer -> pending_seller.
  UPDATE public.profiles SET role = 'pending_seller' WHERE id = v_customer;
  SELECT role::text INTO v_role FROM public.profiles WHERE id = v_customer;
  IF v_role <> 'pending_seller' THEN
    RAISE EXCEPTION 'CHECK 5 FAILED: customer -> pending_seller was blocked (role = %)', v_role;
  END IF;

  -- 6. A pending seller cannot approve themselves.
  UPDATE public.profiles SET role = 'seller' WHERE id = v_customer;
  SELECT role::text INTO v_role FROM public.profiles WHERE id = v_customer;
  IF v_role <> 'pending_seller' THEN
    RAISE EXCEPTION 'CHECK 6 FAILED: pending_seller became % via self-update', v_role;
  END IF;

  RESET ROLE;

  -- ---- Act as the service role (how admin approval runs) ----
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claim.role', 'service_role', true);

  -- 7. Approval still works.
  UPDATE public.profiles SET role = 'seller' WHERE id = v_customer;
  SELECT role::text INTO v_role FROM public.profiles WHERE id = v_customer;
  IF v_role <> 'seller' THEN
    RAISE EXCEPTION 'CHECK 7 FAILED: service role could not approve (role = %)', v_role;
  END IF;

  -- 8. Rejection / demotion still works.
  UPDATE public.profiles SET role = 'customer' WHERE id = v_customer;
  SELECT role::text INTO v_role FROM public.profiles WHERE id = v_customer;
  IF v_role <> 'customer' THEN
    RAISE EXCEPTION 'CHECK 8 FAILED: service role could not demote (role = %)', v_role;
  END IF;

  RAISE NOTICE '057 profile role guard: ALL CHECKS PASSED';
END
$$;

ROLLBACK;
