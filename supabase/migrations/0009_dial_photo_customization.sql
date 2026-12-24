-- Migration 0009: Remove strap customizations and enable custom photo dial printing + live preview config

-- 1. Remove strap customization groups from product links and group definitions
DELETE FROM public.product_customizations
WHERE group_id IN (
  '00000000-0000-4000-8000-000000000401',
  '00000000-0000-4000-8000-000000000402'
);

DELETE FROM public.customization_groups
WHERE id IN (
  '00000000-0000-4000-8000-000000000401',
  '00000000-0000-4000-8000-000000000402'
);

-- Update collection summaries to reflect dial-only and custom dial photo customization
UPDATE public.collections
SET modification_summary = 'Custom dial modifications available: Upload your own dial photograph with live crop & alignment preview, dial colorway finish, and engraved case options.'
WHERE id IN (
  '00000000-0000-4000-8000-000000000901',
  '00000000-0000-4000-8000-000000000902',
  '00000000-0000-4000-8000-000000000903'
);

-- 2. Add per-product dial calibration & custom photo printing configuration
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS dial_config jsonb NOT NULL DEFAULT '{
    "allow_custom_photo": true,
    "additional_price": 0,
    "center_x_pct": 50,
    "center_y_pct": 50,
    "size_pct": 22,
    "hands_style": "silver"
  }'::jsonb;

-- Calibrate seeded watch images so live photo dial overlays align cleanly
UPDATE public.products
SET dial_config = '{
  "allow_custom_photo": true,
  "additional_price": 0,
  "center_x_pct": 50.2,
  "center_y_pct": 50.0,
  "size_pct": 42.5,
  "hands_style": "rose-gold"
}'::jsonb
WHERE slug IN ('obsidian-open-heart', 'atelier-noir-rose');

UPDATE public.products
SET dial_config = '{
  "allow_custom_photo": true,
  "additional_price": 0,
  "center_x_pct": 50.2,
  "center_y_pct": 50.0,
  "size_pct": 25.0,
  "hands_style": "silver"
}'::jsonb
WHERE slug IN ('sovereign-chronograph', 'monarch-steel-chrono');

UPDATE public.products
SET dial_config = '{
  "allow_custom_photo": true,
  "additional_price": 0,
  "center_x_pct": 50.0,
  "center_y_pct": 50.0,
  "size_pct": 17.5,
  "hands_style": "gold"
}'::jsonb
WHERE slug = 'regency-burgundy';

UPDATE public.products
SET dial_config = '{
  "allow_custom_photo": true,
  "additional_price": 0,
  "center_x_pct": 50.0,
  "center_y_pct": 50.0,
  "size_pct": 19.8,
  "hands_style": "dark"
}'::jsonb
WHERE slug = 'nordic-ivory-minimal';

-- 3. Store custom dial photo metadata on cart_items & order_items
ALTER TABLE public.cart_items
  ADD COLUMN IF NOT EXISTS custom_dial_data jsonb;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS custom_dial_image_url text,
  ADD COLUMN IF NOT EXISTS custom_dial_config jsonb,
  ADD COLUMN IF NOT EXISTS custom_dial_price_snapshot numeric(10, 2) NOT NULL DEFAULT 0;

-- 4. Allow authenticated customers to upload cropped dial print images to their own folder in media/customer-dials/<uid>/
DROP POLICY IF EXISTS media_customer_dial_insert ON storage.objects;
CREATE POLICY media_customer_dial_insert
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'customer-dials'
    AND (storage.foldername(name))[2] = (SELECT auth.uid()::text)
  );

-- 5. Update place_order to validate & price custom dial photo printing server-side
CREATE OR REPLACE FUNCTION public.place_order(
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_shipping_address jsonb,
  p_payment_method text,
  p_notes text DEFAULT NULL,
  p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_user_id uuid := (SELECT auth.uid());
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(10, 2) := 0;
  v_shipping_fee numeric(10, 2) := 0;
  v_total numeric(10, 2) := 0;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_qty integer;
  v_option_ids uuid[];
  v_extras numeric(10, 2);
  v_custom_dial_url text;
  v_custom_dial_cfg jsonb;
  v_custom_dial_fee numeric(10, 2) := 0;
  v_unit_price numeric(10, 2);
  v_line_total numeric(10, 2);
  v_order_item_id uuid;
  v_primary_img text;
  v_missing_group text;
  v_opt_rec record;
  v_selected_opt_count integer;
  v_distinct_opt_count integer;
BEGIN
  IF p_customer_name IS NULL OR length(trim(p_customer_name)) < 2 THEN
    RAISE EXCEPTION 'Customer name is required.';
  END IF;
  IF p_customer_email IS NULL OR trim(p_customer_email) !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Valid email address is required.';
  END IF;
  IF p_customer_phone IS NULL OR length(trim(p_customer_phone)) < 7 THEN
    RAISE EXCEPTION 'Valid phone number is required.';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item.';
  END IF;

  v_order_number := 'CW-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_number_seq')::text, 4, '0');

  INSERT INTO public.orders (
    order_number,
    user_id,
    customer_email,
    customer_name,
    customer_phone,
    shipping_address,
    subtotal,
    shipping_fee,
    total_amount,
    status,
    payment_status,
    payment_method,
    notes
  ) VALUES (
    v_order_number,
    v_user_id,
    lower(trim(p_customer_email)),
    trim(p_customer_name),
    trim(p_customer_phone),
    p_shipping_address,
    0,
    0,
    0,
    'pending',
    'unpaid',
    COALESCE(NULLIF(trim(p_payment_method), ''), 'Cash on Delivery / Manual Confirmation'),
    NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item ->> 'quantity')::integer, 0);
    IF v_qty <= 0 OR v_qty > 50 THEN
      RAISE EXCEPTION 'Invalid item quantity.';
    END IF;

    -- Lock product row to ensure atomic stock verification and decrement
    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'product_id')::uuid
    FOR UPDATE;

    IF NOT FOUND OR v_product.is_active = false THEN
      RAISE EXCEPTION 'Selected product is unavailable.';
    END IF;

    IF v_product.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for "%". Available: %.', v_product.name, v_product.stock_quantity;
    END IF;

    -- Extract selected customization option IDs
    SELECT COALESCE(array_agg(val::uuid), ARRAY[]::uuid[])
    INTO v_option_ids
    FROM jsonb_array_elements_text(COALESCE(v_item -> 'option_ids', '[]'::jsonb)) AS t(val);

    v_selected_opt_count := COALESCE(array_length(v_option_ids, 1), 0);

    -- Verify every selected option is active and configured for this exact product
    SELECT count(DISTINCT co.id), COALESCE(sum(co.additional_price), 0)
    INTO v_distinct_opt_count, v_extras
    FROM public.customization_options co
    JOIN public.customization_groups cg ON cg.id = co.group_id
    JOIN public.product_customizations pc ON pc.group_id = cg.id AND pc.product_id = v_product.id
    WHERE co.id = ANY(v_option_ids)
      AND co.is_active = true
      AND cg.is_active = true;

    IF v_distinct_opt_count <> v_selected_opt_count THEN
      RAISE EXCEPTION 'Invalid or inactive customization option selected for "%".', v_product.name;
    END IF;

    -- Verify single-select groups do not receive multiple options
    IF EXISTS (
      SELECT 1
      FROM public.customization_options co
      JOIN public.customization_groups cg ON cg.id = co.group_id
      WHERE co.id = ANY(v_option_ids)
        AND cg.selection_type = 'single'
      GROUP BY cg.id
      HAVING count(*) > 1
    ) THEN
      RAISE EXCEPTION 'Multiple options selected for a single-choice group on "%".', v_product.name;
    END IF;

    -- Verify all required customization groups for this product were satisfied
    SELECT cg.display_title
    INTO v_missing_group
    FROM public.product_customizations pc
    JOIN public.customization_groups cg ON cg.id = pc.group_id
    WHERE pc.product_id = v_product.id
      AND cg.is_active = true
      AND COALESCE(pc.is_required_override, cg.is_required) = true
      AND EXISTS (
        SELECT 1 FROM public.customization_options co
        WHERE co.group_id = cg.id AND co.is_active = true
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.customization_options co
        WHERE co.group_id = cg.id AND co.id = ANY(v_option_ids)
      )
    LIMIT 1;

    IF v_missing_group IS NOT NULL THEN
      RAISE EXCEPTION 'Missing required customization "%" for "%".', v_missing_group, v_product.name;
    END IF;

    -- Validate optional custom dial photo print request & enforce server-side price
    v_custom_dial_url := NULLIF(trim(COALESCE(v_item ->> 'custom_dial_image_url', '')), '');
    v_custom_dial_cfg := v_item -> 'custom_dial_config';
    v_custom_dial_fee := 0;

    IF v_custom_dial_url IS NOT NULL THEN
      IF COALESCE((v_product.dial_config ->> 'allow_custom_photo')::boolean, true) = false THEN
        RAISE EXCEPTION 'Custom photo dial printing is not enabled for "%".', v_product.name;
      END IF;
      IF v_custom_dial_url !~* '^https://xnvkvjetdpghgkvatjcx\.supabase\.co/storage/v1/object/public/media/customer-dials/' THEN
        RAISE EXCEPTION 'Invalid custom dial artwork reference for "%".', v_product.name;
      END IF;
      v_custom_dial_fee := GREATEST(COALESCE((v_product.dial_config ->> 'additional_price')::numeric, 0), 0);
    ELSE
      v_custom_dial_cfg := NULL;
    END IF;

    v_unit_price := round(v_product.base_price + v_extras + v_custom_dial_fee, 2);
    v_line_total := round(v_unit_price * v_qty, 2);
    v_subtotal := v_subtotal + v_line_total;

    SELECT pi.image_url INTO v_primary_img
    FROM public.product_images pi
    WHERE pi.product_id = v_product.id
    ORDER BY pi.is_primary DESC, pi.sort_order ASC
    LIMIT 1;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_name_snapshot,
      product_image_snapshot,
      base_price_snapshot,
      unit_price_snapshot,
      quantity,
      line_total,
      custom_dial_image_url,
      custom_dial_config,
      custom_dial_price_snapshot
    ) VALUES (
      v_order_id,
      v_product.id,
      v_product.name,
      v_primary_img,
      v_product.base_price,
      v_unit_price,
      v_qty,
      v_line_total,
      v_custom_dial_url,
      v_custom_dial_cfg,
      v_custom_dial_fee
    )
    RETURNING id INTO v_order_item_id;

    FOR v_opt_rec IN
      SELECT cg.name AS group_name, co.name AS option_name, co.additional_price
      FROM public.customization_options co
      JOIN public.customization_groups cg ON cg.id = co.group_id
      WHERE co.id = ANY(v_option_ids)
    LOOP
      INSERT INTO public.order_item_customizations (
        order_item_id,
        group_name_snapshot,
        option_name_snapshot,
        additional_price_snapshot
      ) VALUES (
        v_order_item_id,
        v_opt_rec.group_name,
        v_opt_rec.option_name,
        v_opt_rec.additional_price
      );
    END LOOP;

    -- Atomically decrement stock
    UPDATE public.products
    SET stock_quantity = stock_quantity - v_qty
    WHERE id = v_product.id;
  END LOOP;

  v_shipping_fee := CASE WHEN v_subtotal >= 1500 THEN 0 ELSE 99 END;
  v_total := round(v_subtotal + v_shipping_fee, 2);

  UPDATE public.orders
  SET subtotal = v_subtotal,
      shipping_fee = v_shipping_fee,
      total_amount = v_total
  WHERE id = v_order_id;

  RETURN (
    SELECT jsonb_build_object(
      'id', o.id,
      'order_number', o.order_number,
      'user_id', o.user_id,
      'customer_email', o.customer_email,
      'customer_name', o.customer_name,
      'customer_phone', o.customer_phone,
      'shipping_address', o.shipping_address,
      'subtotal', o.subtotal,
      'shipping_fee', o.shipping_fee,
      'total_amount', o.total_amount,
      'status', o.status,
      'payment_status', o.payment_status,
      'payment_method', o.payment_method,
      'notes', o.notes,
      'created_at', o.created_at,
      'updated_at', o.updated_at,
      'items', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', oi.id,
            'product_id', oi.product_id,
            'product_name_snapshot', oi.product_name_snapshot,
            'product_image_snapshot', oi.product_image_snapshot,
            'base_price_snapshot', oi.base_price_snapshot,
            'unit_price_snapshot', oi.unit_price_snapshot,
            'quantity', oi.quantity,
            'line_total', oi.line_total,
            'custom_dial_image_url', oi.custom_dial_image_url,
            'custom_dial_config', oi.custom_dial_config,
            'custom_dial_price_snapshot', oi.custom_dial_price_snapshot,
            'customizations', COALESCE((
              SELECT jsonb_agg(
                jsonb_build_object(
                  'id', oic.id,
                  'group_name_snapshot', oic.group_name_snapshot,
                  'option_name_snapshot', oic.option_name_snapshot,
                  'additional_price_snapshot', oic.additional_price_snapshot
                )
              )
              FROM public.order_item_customizations oic
              WHERE oic.order_item_id = oi.id
            ), '[]'::jsonb)
          )
        )
        FROM public.order_items oi
        WHERE oi.order_id = o.id
      ), '[]'::jsonb)
    )
    FROM public.orders o
    WHERE o.id = v_order_id
  );
END;
$function$;

-- 6. Include custom dial artwork fields in public order tracking snapshot
CREATE OR REPLACE FUNCTION public.track_order_public(
  p_order_number text,
  p_email text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
DECLARE
  v_order_key text := upper(trim(COALESCE(p_order_number, '')));
  v_email text := lower(trim(COALESCE(p_email, '')));
  v_recent_failures integer;
  v_result jsonb;
BEGIN
  IF v_order_key = '' OR v_email = '' THEN
    RAISE EXCEPTION 'Order number and email are required.';
  END IF;

  SELECT count(*)
  INTO v_recent_failures
  FROM private.order_lookup_attempts
  WHERE order_key = v_order_key
    AND succeeded = false
    AND attempted_at > now() - interval '10 minutes';

  IF v_recent_failures >= 5 THEN
    RAISE EXCEPTION 'Too many failed lookup attempts for this order. Please wait 10 minutes before trying again.'
      USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'id', o.id,
    'order_number', o.order_number,
    'customer_name', o.customer_name,
    'customer_email', o.customer_email,
    'status', o.status,
    'payment_status', o.payment_status,
    'payment_method', o.payment_method,
    'subtotal', o.subtotal,
    'shipping_fee', o.shipping_fee,
    'total_amount', o.total_amount,
    'shipping_address', jsonb_build_object(
      'city', o.shipping_address ->> 'city',
      'state', o.shipping_address ->> 'state',
      'postalCode', o.shipping_address ->> 'postalCode',
      'country', o.shipping_address ->> 'country'
    ),
    'created_at', o.created_at,
    'updated_at', o.updated_at,
    'items', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', oi.id,
          'product_id', oi.product_id,
          'product_name_snapshot', oi.product_name_snapshot,
          'product_image_snapshot', oi.product_image_snapshot,
          'base_price_snapshot', oi.base_price_snapshot,
          'unit_price_snapshot', oi.unit_price_snapshot,
          'quantity', oi.quantity,
          'line_total', oi.line_total,
          'custom_dial_image_url', oi.custom_dial_image_url,
          'custom_dial_price_snapshot', oi.custom_dial_price_snapshot,
          'customizations', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', oic.id,
                'group_name_snapshot', oic.group_name_snapshot,
                'option_name_snapshot', oic.option_name_snapshot,
                'additional_price_snapshot', oic.additional_price_snapshot
              )
            )
            FROM public.order_item_customizations oic
            WHERE oic.order_item_id = oi.id
          ), '[]'::jsonb)
        )
      )
      FROM public.order_items oi
      WHERE oi.order_id = o.id
    ), '[]'::jsonb)
  )
  INTO v_result
  FROM public.orders o
  WHERE upper(o.order_number) = v_order_key
    AND lower(o.customer_email) = v_email;

  INSERT INTO private.order_lookup_attempts (order_key, succeeded)
  VALUES (v_order_key, v_result IS NOT NULL);

  RETURN v_result;
END;
$function$;
