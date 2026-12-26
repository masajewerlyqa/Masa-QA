-- =============================================================================
-- Demo stores: visible only to an allow-list of users.
--
-- Used for the App Store review accounts. A store with is_demo = true (and its
-- products and product images) is hidden by RLS from everyone except:
--   - users listed in demo_store_viewers for that store,
--   - the store's owner and members,
--   - admins.
-- Enforced in the database so the website, Android and iOS (any app version)
-- all get the same result without app code changes. Every existing store keeps
-- is_demo = false, so nothing else changes.
-- =============================================================================

-- 1. Flag on stores --------------------------------------------------------------
ALTER TABLE public.stores
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN public.stores.is_demo IS
  'Demo store: hidden from the public; visible only to demo_store_viewers, the store team and admins.';

-- 2. Allow-list -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.demo_store_viewers (
  store_id   UUID NOT NULL REFERENCES public.stores (id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (store_id, user_id)
);

-- RLS on with no policies: only the service role (SQL editor / server) can read
-- or change the list. Clients never see who is allowed.
ALTER TABLE public.demo_store_viewers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.demo_store_viewers FROM anon, authenticated;

-- 3. Visibility check -------------------------------------------------------------
-- SECURITY DEFINER so it can read stores / store_members / demo_store_viewers
-- without going through their RLS (no policy recursion).
CREATE OR REPLACE FUNCTION public.can_view_store(p_store_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    NOT EXISTS (
      SELECT 1 FROM public.stores s WHERE s.id = p_store_id AND s.is_demo
    )
    OR (
      auth.uid() IS NOT NULL
      AND (
        EXISTS (
          SELECT 1 FROM public.demo_store_viewers v
          WHERE v.store_id = p_store_id AND v.user_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1 FROM public.stores s
          WHERE s.id = p_store_id AND s.owner_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1 FROM public.store_members m
          WHERE m.store_id = p_store_id AND m.user_id = auth.uid()
        )
        OR public.current_user_role() = 'admin'
      )
    );
$$;

COMMENT ON FUNCTION public.can_view_store(UUID) IS
  'True unless the store is a demo store and the caller is not on its allow-list, team, or an admin.';

-- Product images reach their store through the product. Separate definer
-- function so image visibility depends only on the store (not on product
-- status), keeping today's behaviour for every non-demo product.
CREATE OR REPLACE FUNCTION public.can_view_product_store(p_product_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    (SELECT public.can_view_store(p.store_id) FROM public.products p WHERE p.id = p_product_id),
    true
  );
$$;

REVOKE ALL ON FUNCTION public.can_view_store(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_view_product_store(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_store(UUID) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_view_product_store(UUID) TO anon, authenticated, service_role;

-- 4. Public read policies ---------------------------------------------------------
-- Same conditions as before, plus the demo check.

DROP POLICY IF EXISTS "Stores are viewable by everyone" ON public.stores;
CREATE POLICY "Stores are viewable by everyone"
  ON public.stores FOR SELECT
  USING (public.can_view_store(id));

DROP POLICY IF EXISTS "Active products viewable by everyone" ON public.products;
CREATE POLICY "Active products viewable by everyone"
  ON public.products FOR SELECT
  USING (
    deleted_at IS NULL
    AND (status = 'active' OR status = 'out_of_stock')
    AND public.can_view_store(store_id)
  );

DROP POLICY IF EXISTS "Product images viewable with product" ON public.product_images;
CREATE POLICY "Product images viewable with product"
  ON public.product_images FOR SELECT
  USING (public.can_view_product_store(product_id));

-- 5. Best sellers (SECURITY DEFINER, bypasses RLS): never rank demo stores -------
DROP FUNCTION IF EXISTS public.best_seller_product_ids(INT);

CREATE FUNCTION public.best_seller_product_ids(limit_count INT DEFAULT 10)
RETURNS TABLE (product_id UUID)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT oi.product_id
  FROM public.order_items oi
  JOIN public.orders o ON o.id = oi.order_id
  JOIN public.products p ON p.id = oi.product_id
  JOIN public.stores s ON s.id = p.store_id
  WHERE o.status::TEXT NOT IN ('cancelled', 'refunded')
    AND s.status::TEXT = 'approved'
    AND NOT s.is_demo
    AND p.deleted_at IS NULL
    AND p.status::TEXT IN ('active', 'out_of_stock')
  GROUP BY oi.product_id
  ORDER BY SUM(oi.quantity) DESC, oi.product_id
  LIMIT LEAST(GREATEST(limit_count, 1), 50);
$$;

COMMENT ON FUNCTION public.best_seller_product_ids(INT) IS
  'Public ranking of visible product ids by units sold (non-cancelled orders, approved non-demo stores). Ids only.';

REVOKE ALL ON FUNCTION public.best_seller_product_ids(INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.best_seller_product_ids(INT) TO anon, authenticated;

-- 6. Check (read-only): every SELECT policy on the three tables. Policies are
-- OR-ed, so any other public one without the demo check would still leak.
SELECT tablename, policyname, cmd, qual
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('stores', 'products', 'product_images')
  AND cmd IN ('SELECT', 'ALL')
ORDER BY tablename, policyname;
