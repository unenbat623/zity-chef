-- Orders are written by the server only.
--
-- "orders_own" was FOR ALL, and `authenticated` holds table-wide INSERT and
-- UPDATE from the init migration. So anyone with the public anon key (an
-- anonymous session is enough) could insert an order with status 'paid', or
-- move their own to 'delivered' and collect loyalty points, without paying.
-- The API now writes orders with the service role, after the payment check.

DROP POLICY IF EXISTS "orders_own" ON public.orders;
DROP POLICY IF EXISTS "orders_own_read" ON public.orders;
CREATE POLICY "orders_own_read" ON public.orders
  FOR SELECT USING (auth.uid() = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.orders FROM anon, authenticated;
