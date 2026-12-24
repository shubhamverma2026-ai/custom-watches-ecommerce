-- Migration 0007: Split Anon Public Read Policies (avoids calling is_admin() for anon role)
-- Target Project: custom-watches (xnvkvjetdpghgkvatjcx)

DO $$
DECLARE
  tbl text;
BEGIN
  -- 1. Tables with is_active = true
  FOREACH tbl IN ARRAY ARRAY[
    'hero_banners',
    'categories',
    'products',
    'collections',
    'customization_groups',
    'customization_options'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', tbl || '_public_read', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO anon USING (is_active = true)',
      tbl || '_anon_read',
      tbl
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (is_active = true OR public.is_admin())',
      tbl || '_auth_read',
      tbl
    );
  END LOOP;

  -- 2. Tables with is_visible = true
  FOREACH tbl IN ARRAY ARRAY['homepage_sections', 'testimonials']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', tbl || '_public_read', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO anon USING (is_visible = true)',
      tbl || '_anon_read',
      tbl
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (is_visible = true OR public.is_admin())',
      tbl || '_auth_read',
      tbl
    );
  END LOOP;
END $$;

-- 3. Join / child tables referencing parent products or collections
DROP POLICY IF EXISTS "product_images_public_read" ON public.product_images;
CREATE POLICY "product_images_anon_read"
  ON public.product_images FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active = true));
CREATE POLICY "product_images_auth_read"
  ON public.product_images FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND (p.is_active = true OR public.is_admin())));

DROP POLICY IF EXISTS "collection_products_public_read" ON public.collection_products;
CREATE POLICY "collection_products_anon_read"
  ON public.collection_products FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.collections c WHERE c.id = collection_id AND c.is_active = true));
CREATE POLICY "collection_products_auth_read"
  ON public.collection_products FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.collections c WHERE c.id = collection_id AND (c.is_active = true OR public.is_admin())));

DROP POLICY IF EXISTS "product_customizations_public_read" ON public.product_customizations;
CREATE POLICY "product_customizations_anon_read"
  ON public.product_customizations FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_active = true));
CREATE POLICY "product_customizations_auth_read"
  ON public.product_customizations FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND (p.is_active = true OR public.is_admin())));
