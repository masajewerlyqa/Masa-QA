-- Verification for migration 058 (content reports and user blocks).
--
-- Run in the Supabase SQL editor AFTER applying 058. Everything happens inside
-- one transaction that is rolled back, so no data changes. It needs at least
-- one profile with role = 'customer', one other profile, and one review.
--
-- Success returns one row: 058 content reports: ALL CHECKS PASSED
-- Any failure raises an exception naming the check.

BEGIN;

DO $$
DECLARE
  v_customer uuid;
  v_other uuid;
  v_review uuid;
  v_rows int;
  v_admin_notifications int;
BEGIN
  SELECT id INTO v_customer FROM public.profiles WHERE role = 'customer' LIMIT 1;
  IF v_customer IS NULL THEN
    RAISE EXCEPTION 'Setup: no profile with role = customer to test with';
  END IF;
  SELECT id INTO v_other FROM public.profiles WHERE id <> v_customer LIMIT 1;
  SELECT id INTO v_review FROM public.reviews LIMIT 1;
  IF v_other IS NULL OR v_review IS NULL THEN
    RAISE EXCEPTION 'Setup: need a second profile and one review';
  END IF;

  SELECT count(*) INTO v_admin_notifications FROM public.notifications WHERE type = 'content_report';

  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_customer, 'role', 'authenticated')::text,
    true
  );
  SET LOCAL ROLE authenticated;

  -- 1. A user can report a review as themselves
  INSERT INTO public.content_reports (reporter_id, target_type, target_id, reason)
  VALUES (v_customer, 'review', v_review, 'spam');

  -- 2. A user cannot report on behalf of someone else
  BEGIN
    INSERT INTO public.content_reports (reporter_id, target_type, target_id, reason)
    VALUES (v_other, 'review', v_review, 'spam');
    RAISE EXCEPTION 'Check 2 failed: reported as another user';
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN NULL;
  END;

  -- 3. A user cannot file a pre-resolved report
  BEGIN
    INSERT INTO public.content_reports (reporter_id, target_type, target_id, reason, status)
    VALUES (v_customer, 'product', gen_random_uuid(), 'spam', 'dismissed');
    RAISE EXCEPTION 'Check 3 failed: filed a dismissed report';
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN NULL;
  END;

  -- 4. A user cannot resolve their own report
  UPDATE public.content_reports SET status = 'dismissed' WHERE reporter_id = v_customer;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN
    RAISE EXCEPTION 'Check 4 failed: non-admin resolved a report';
  END IF;

  -- 5. A user can block and see only their own blocks
  INSERT INTO public.user_blocks (blocker_id, blocked_id) VALUES (v_customer, v_other);
  SELECT count(*) INTO v_rows FROM public.user_blocks WHERE blocker_id <> v_customer;
  IF v_rows <> 0 THEN
    RAISE EXCEPTION 'Check 5 failed: saw another user''s blocks';
  END IF;

  -- 6. A user cannot create a block for someone else
  BEGIN
    INSERT INTO public.user_blocks (blocker_id, blocked_id) VALUES (v_other, v_customer);
    RAISE EXCEPTION 'Check 6 failed: blocked on behalf of another user';
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN NULL;
  END;

  -- 7. An author cannot approve their own review
  SELECT count(*) INTO v_rows FROM public.reviews WHERE customer_id = v_customer AND status = 'approved';
  UPDATE public.reviews SET status = 'approved' WHERE customer_id = v_customer;
  IF (SELECT count(*) FROM public.reviews WHERE customer_id = v_customer AND status = 'approved') <> v_rows THEN
    RAISE EXCEPTION 'Check 7 failed: author self-approved a review';
  END IF;

  RESET ROLE;

  -- 8. Admins were notified of the report (only if any admin exists)
  IF EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin') THEN
    IF (SELECT count(*) FROM public.notifications WHERE type = 'content_report') <= v_admin_notifications THEN
      RAISE EXCEPTION 'Check 8 failed: no admin notification for a new report';
    END IF;
  END IF;

END;
$$;

SELECT '058 content reports: ALL CHECKS PASSED' AS result;

ROLLBACK;
