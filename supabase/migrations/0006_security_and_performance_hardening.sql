-- Migration 0006: Advisor Hardening (Function Privileges, Covering FK Indexes & Split Admin Policies)
-- Target Project: custom-watches (xnvkvjetdpghgkvatjcx)

-- 1. Restrict SECURITY DEFINER function execution grants
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats() TO authenticated;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 2. Add covering indexes for all remaining foreign keys
CREATE INDEX IF NOT EXISTS idx_cart_item_customizations_cart_item_id ON public.cart_item_customizations(cart_item_id);
CREATE INDEX IF NOT EXISTS idx_cart_item_customizations_group_id ON public.cart_item_customizations(group_id);
CREATE INDEX IF NOT EXISTS idx_cart_item_customizations_option_id ON public.cart_item_customizations(option_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product_id ON public.cart_items(product_id);
CREATE INDEX IF NOT EXISTS idx_collection_products_product_id ON public.collection_products(product_id);
CREATE INDEX IF NOT EXISTS idx_collections_featured_product_id ON public.collections(featured_product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_product_customizations_group_id ON public.product_customizations(group_id);
CREATE INDEX IF NOT EXISTS idx_wishlists_product_id ON public.wishlists(product_id);

-- 3. Split FOR ALL admin policies into INSERT / UPDATE / DELETE so SELECT has one unified policy
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'site_settings',
    'homepage_sections',
    'hero_banners',
    'testimonials',
    'categories',
    'products',
    'product_images',
    'collections',
    'collection_products',
    'customization_groups',
    'customization_options',
    'product_customizations'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_admin_all', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_admin())',
      t || '_admin_insert',
      t
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())',
      t || '_admin_update',
      t
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (public.is_admin())',
      t || '_admin_delete',
      t
    );
  END LOOP;
END $$;
