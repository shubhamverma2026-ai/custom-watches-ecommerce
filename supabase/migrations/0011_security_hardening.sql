-- Migration 0011: Comprehensive database security hardening, RPC access restriction, and rate limiting

-- 1. Lock down private.order_lookup_attempts with explicit deny-all RLS policy + IP/email tracking
ALTER TABLE private.order_lookup_attempts
  ADD COLUMN IF NOT EXISTS email_key text,
  ADD COLUMN IF NOT EXISTS client_ip text;

CREATE INDEX IF NOT EXISTS idx_order_lookup_attempts_email_time
  ON private.order_lookup_attempts (email_key, attempted_at DESC);

CREATE INDEX IF NOT EXISTS idx_order_lookup_attempts_ip_time
  ON private.order_lookup_attempts (client_ip, attempted_at DESC);

DROP POLICY IF EXISTS order_lookup_deny_all ON private.order_lookup_attempts;
CREATE POLICY order_lookup_deny_all
  ON private.order_lookup_attempts
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- 2. Tighten Storage RLS regex for customer dial photo uploads
DROP POLICY IF EXISTS media_customer_dial_insert ON storage.objects;
CREATE POLICY media_customer_dial_insert
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'customer-dials'
    AND (storage.foldername(name))[2] = (SELECT auth.uid()::text)
    AND name ~* '^customer-dials/[0-9a-f-]+/[0-9]+-[a-z0-9]+\.jpg$'
  );

-- 3. Harden place_order: require authenticated user, rate limit per user, and bound all input sizes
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
  v_recent_order_count integer := 0;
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
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Please sign in before placing an order.'
      USING ERRCODE = '42501';
  END IF;

  -- Server-side rate limit: max 5 orders per customer per 10 minutes
  SELECT count(*)
  INTO v_recent_order_count
  FROM public.orders
  WHERE user_id = v_user_id
    AND created_at > now() - interval '10 minutes';

  IF v_recent_order_count >= 5 THEN
    RAISE EXCEPTION 'Too many orders submitted recently. Please wait a few minutes before placing another order.'
      USING ERRCODE = '42501';
  END IF;

  IF p_customer_name IS NULL OR length(trim(p_customer_name)) < 2 OR length(trim(p_customer_name)) > 120 THEN
    RAISE EXCEPTION 'Customer name must be between 2 and 120 characters.';
  END IF;
  IF p_customer_email IS NULL OR length(trim(p_customer_email)) > 254 OR trim(p_customer_email) !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'Valid email address is required.';
  END IF;
  IF p_customer_phone IS NULL OR length(trim(p_customer_phone)) < 7 OR length(trim(p_customer_phone)) > 24 THEN
    RAISE EXCEPTION 'Valid phone number is required.';
  END IF;
  IF p_notes IS NOT NULL AND length(p_notes) > 500 THEN
    RAISE EXCEPTION 'Order notes must be 500 characters or less.';
  END IF;
  IF p_shipping_address IS NULL OR jsonb_typeof(p_shipping_address) <> 'object' OR pg_column_size(p_shipping_address) > 4096 THEN
    RAISE EXCEPTION 'Valid shipping address is required.';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 25 THEN
    RAISE EXCEPTION 'Order must contain between 1 and 25 line items.';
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
    COALESCE(NULLIF(left(trim(p_payment_method), 80), ''), 'Cash on Delivery / Manual Confirmation'),
    NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item ->> 'quantity')::integer, 0);
    IF v_qty <= 0 OR v_qty > 50 THEN
      RAISE EXCEPTION 'Invalid item quantity.';
    END IF;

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

    SELECT COALESCE(array_agg(val::uuid), ARRAY[]::uuid[])
    INTO v_option_ids
    FROM jsonb_array_elements_text(COALESCE(v_item -> 'option_ids', '[]'::jsonb)) AS t(val);

    v_selected_opt_count := COALESCE(array_length(v_option_ids, 1), 0);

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

    v_custom_dial_url := NULLIF(trim(COALESCE(v_item ->> 'custom_dial_image_url', '')), '');
    v_custom_dial_cfg := v_item -> 'custom_dial_config';
    v_custom_dial_fee := 0;

    IF v_custom_dial_url IS NOT NULL THEN
      IF COALESCE((v_product.dial_config ->> 'allow_custom_photo')::boolean, true) = false THEN
        RAISE EXCEPTION 'Custom photo dial printing is not enabled for "%".', v_product.name;
      END IF;
      IF v_custom_dial_url !~* ('^https://xnvkvjetdpghgkvatjcx\.supabase\.co/storage/v1/object/public/media/customer-dials/' || v_user_id::text || '/[0-9]+-[a-z0-9]+\.jpg$') THEN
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

REVOKE ALL ON FUNCTION public.place_order(text, text, text, jsonb, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, jsonb, text, text, jsonb) TO authenticated;

-- 4. Harden track_order_public with per-order, per-email, and per-IP rate limiting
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
  v_headers jsonb;
  v_client_ip text;
  v_order_failures integer := 0;
  v_email_failures integer := 0;
  v_ip_failures integer := 0;
  v_result jsonb;
BEGIN
  IF v_order_key = '' OR v_email = '' OR length(v_order_key) > 60 OR length(v_email) > 254 THEN
    RAISE EXCEPTION 'Valid order number and email are required.';
  END IF;

  BEGIN
    v_headers := NULLIF(current_setting('request.headers', true), '')::jsonb;
  EXCEPTION WHEN OTHERS THEN
    v_headers := '{}'::jsonb;
  END;

  v_client_ip := NULLIF(trim(split_part(COALESCE(v_headers ->> 'cf-connecting-ip', v_headers ->> 'x-forwarded-for', ''), ',', 1)), '');

  SELECT count(*)
  INTO v_order_failures
  FROM private.order_lookup_attempts
  WHERE order_key = v_order_key
    AND succeeded = false
    AND attempted_at > now() - interval '10 minutes';

  SELECT count(*)
  INTO v_email_failures
  FROM private.order_lookup_attempts
  WHERE email_key = v_email
    AND succeeded = false
    AND attempted_at > now() - interval '10 minutes';

  IF v_client_ip IS NOT NULL THEN
    SELECT count(*)
    INTO v_ip_failures
    FROM private.order_lookup_attempts
    WHERE client_ip = v_client_ip
      AND succeeded = false
      AND attempted_at > now() - interval '10 minutes';
  END IF;

  IF v_order_failures >= 5 OR v_email_failures >= 10 OR v_ip_failures >= 15 THEN
    RAISE EXCEPTION 'Too many failed lookup attempts. Please wait 10 minutes before trying again.'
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

  INSERT INTO private.order_lookup_attempts (order_key, email_key, client_ip, succeeded)
  VALUES (v_order_key, v_email, v_client_ip, v_result IS NOT NULL);

  RETURN v_result;
END;
$function$;
