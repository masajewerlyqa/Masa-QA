-- =============================================================================
-- Best sellers for the mobile app home screen.
-- order_items is RLS-protected (buyers/sellers only see their own rows), so a
-- public ranking needs a SECURITY DEFINER function. It returns product ids
-- only, in rank order — no order rows, customer data, or sales figures — and
-- only for products the public can already see (same filter as the
-- "Active products viewable by everyone" policy, in approved stores).
-- =============================================================================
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
    AND p.deleted_at IS NULL
    AND p.status::TEXT IN ('active', 'out_of_stock')
  GROUP BY oi.product_id
  ORDER BY SUM(oi.quantity) DESC, oi.product_id
  LIMIT LEAST(GREATEST(limit_count, 1), 50);
$$;

COMMENT ON FUNCTION public.best_seller_product_ids(INT) IS
  'Public ranking of visible product ids by units sold (non-cancelled orders, approved stores). Ids only.';

REVOKE ALL ON FUNCTION public.best_seller_product_ids(INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.best_seller_product_ids(INT) TO anon, authenticated;
