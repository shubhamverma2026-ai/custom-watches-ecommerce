-- Migration 0005: Initial Storefront Seed Data (Idempotent)
-- Target Project: custom-watches (xnvkvjetdpghgkvatjcx)

-- 1. Site Settings
INSERT INTO public.site_settings (
  id, brand_name, tagline, currency_code, currency_symbol,
  contact_email, contact_phone, contact_address,
  social_links, footer_links, policy_links,
  copyright_text, seo_title, seo_description
) VALUES (
  1,
  'Custom Watches',
  'Bespoke Timepieces Crafted Around Your Style',
  'INR',
  'Rs.',
  'concierge@customwatches.in',
  '+91 98765 43210',
  '42 Heritage Horology Lane, MG Road, Bengaluru 560001',
  '[
    {"platform":"instagram","label":"Instagram","url":"https://instagram.com"},
    {"platform":"facebook","label":"Facebook","url":"https://facebook.com"},
    {"platform":"youtube","label":"YouTube","url":"https://youtube.com"}
  ]'::jsonb,
  '[
    {"label":"Home","href":"/"},
    {"label":"Shop Watches","href":"/shop"},
    {"label":"Track Order","href":"/track-order"},
    {"label":"My Account","href":"/account"},
    {"label":"Wishlist","href":"/wishlist"}
  ]'::jsonb,
  '[
    {"label":"Custom Order Policy","href":"/shop"},
    {"label":"Shipping & Delivery","href":"/track-order"},
    {"label":"Warranty & Care","href":"/account"},
    {"label":"Privacy Policy","href":"/account"}
  ]'::jsonb,
  '© 2026 Custom Watches. All rights reserved.',
  'Custom Watches — Bespoke Timepieces',
  'Explore curated wristwatch collections and customize dials, straps, and finishes tailored to your style.'
)
ON CONFLICT (id) DO NOTHING;

-- 2. Homepage Sections (Testimonials disabled by default to match Canva PDF)
INSERT INTO public.homepage_sections (id, section_key, title, subtitle, bg_style, is_visible, sort_order)
VALUES
  ('00000000-0000-4000-8000-000000000101', 'hero_carousel', 'Promotional Hero Banner', NULL, NULL, true, 1),
  ('00000000-0000-4000-8000-000000000102', 'collections_header', 'EXPLORE THE COLLECTION DESIGNED FOR YOU', NULL, '{"type":"solid","from":"#FFFFFF","to":"#FFFFFF","textColor":"#7A1C1C"}'::jsonb, true, 2),
  ('00000000-0000-4000-8000-000000000103', 'collections_list', 'Explore The Collection', NULL, NULL, true, 3),
  ('00000000-0000-4000-8000-000000000104', 'discover_style', 'DISCOVER YOUR STYLE', NULL, '{"type":"gradient","from":"#FFF6F7","via":"#FDECEF","to":"#FBDCE2","direction":"180deg","textColor":"#111111"}'::jsonb, true, 4),
  ('00000000-0000-4000-8000-000000000105', 'testimonials', 'CLIENT STORIES', NULL, NULL, false, 5)
ON CONFLICT (section_key) DO NOTHING;

-- 3. Hero Banners
INSERT INTO public.hero_banners (id, heading, subheading, discount_text, cta_text, cta_link, image_url, is_active, sort_order)
VALUES
  ('00000000-0000-4000-8000-000000000201', 'GIFT of TIME', 'UP TO', '30%', 'SHOP NOW', '/shop', '', true, 1),
  ('00000000-0000-4000-8000-000000000202', 'CRAFT YOUR SIGNATURE', 'CUSTOM DIALS & STRAPS', 'NEW', 'EXPLORE COLLECTION', '/discover/sovereign-chronograph', '', true, 2)
ON CONFLICT (id) DO NOTHING;

-- 4. Categories
INSERT INTO public.categories (id, name, slug, description, image_url, is_active, sort_order)
VALUES
  ('00000000-0000-4000-8000-000000000301', 'Chronograph', 'chronograph', 'Precision multi-dial steel and leather chronographs.', '/images/watch-chronograph.jpg', true, 1),
  ('00000000-0000-4000-8000-000000000302', 'Skeleton & Open-Heart', 'skeleton', 'Exposed mechanical movements crafted for collectors.', '/images/watch-openheart.jpg', true, 2),
  ('00000000-0000-4000-8000-000000000303', 'Classic Dress', 'classic-dress', 'Slim editorial dress watches with sunburst and enamel dials.', '/images/watch-heritage-burgundy.jpg', true, 3),
  ('00000000-0000-4000-8000-000000000304', 'Minimalist', 'minimalist', 'Clean Bauhaus proportions and lightweight titanium cases.', '/images/watch-minimal-ivory.jpg', true, 4)
ON CONFLICT (slug) DO NOTHING;

-- 5. Customization Groups
INSERT INTO public.customization_groups (id, name, display_title, description, selection_type, is_required, is_active)
VALUES
  ('00000000-0000-4000-8000-000000000401', 'Strap Type', 'Select Strap Material', 'Choose the wrist feel and silhouette that fits your occasion.', 'single', true, true),
  ('00000000-0000-4000-8000-000000000402', 'Strap Color', 'Strap Colorway', 'Pair your timepiece with a refined strap shade.', 'single', true, true),
  ('00000000-0000-4000-8000-000000000403', 'Dial Finish', 'Dial Color & Finish', 'Customize the dial face and index contrast.', 'single', true, true),
  ('00000000-0000-4000-8000-000000000404', 'Case & Bezel', 'Case Finish & Engraving', 'Choose metallic plating or add a custom caseback finish.', 'single', false, true)
ON CONFLICT (id) DO NOTHING;

-- 6. Customization Options
INSERT INTO public.customization_options (id, group_id, name, description, swatch_hex, additional_price, is_active, sort_order)
VALUES
  ('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000401', 'Italian Calfskin Leather', 'Supple full-grain leather with tonal hand stitching.', '#2B2118', 0, true, 1),
  ('00000000-0000-4000-8000-000000000502', '00000000-0000-4000-8000-000000000401', 'Alligator-Embossed Leather', 'Structured dress-grade strap with quick-release spring bars.', '#161616', 250, true, 2),
  ('00000000-0000-4000-8000-000000000503', '00000000-0000-4000-8000-000000000401', 'Brushed 316L Steel Mesh', 'Breathable Milanese weave with micro-adjust clasp.', '#B8BDC2', 450, true, 3),
  ('00000000-0000-4000-8000-000000000504', '00000000-0000-4000-8000-000000000402', 'Obsidian Black', 'Timeless formal matte black.', '#151515', 0, true, 1),
  ('00000000-0000-4000-8000-000000000505', '00000000-0000-4000-8000-000000000402', 'Warm Cognac', 'Rich saddle tan that develops a subtle patina.', '#8C4A27', 100, true, 2),
  ('00000000-0000-4000-8000-000000000506', '00000000-0000-4000-8000-000000000402', 'Midnight Navy', 'Deep marine blue for everyday tailoring.', '#1E2D4C', 100, true, 3),
  ('00000000-0000-4000-8000-000000000507', '00000000-0000-4000-8000-000000000403', 'Matte Noir', 'Anti-reflective deep black dial.', '#141414', 0, true, 1),
  ('00000000-0000-4000-8000-000000000508', '00000000-0000-4000-8000-000000000403', 'Sunburst Burgundy', 'Signature deep crimson radial sunray finish.', '#7A1C1C', 300, true, 2),
  ('00000000-0000-4000-8000-000000000509', '00000000-0000-4000-8000-000000000403', 'Porcelain Ivory', 'Warm cream lacquer dial with crisp contrast.', '#F3EFE4', 150, true, 3),
  ('00000000-0000-4000-8000-000000000510', '00000000-0000-4000-8000-000000000404', 'Brushed Silver Steel', 'Satin-finished stainless steel housing.', '#C4C7CE', 0, true, 1),
  ('00000000-0000-4000-8000-000000000511', '00000000-0000-4000-8000-000000000404', '18K Rose Gold PVD', 'Warm rose-gold bezel and crown highlights.', '#C68B6B', 350, true, 2)
ON CONFLICT (id) DO NOTHING;

-- 7. Products
INSERT INTO public.products (id, category_id, name, slug, short_description, description, base_price, compare_at_price, sku, stock_quantity, is_active, is_featured, specifications)
VALUES
  ('00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000302', 'Obsidian Open-Heart', 'obsidian-open-heart', 'Rose-gold skeleton aperture set in a matte black architectural case.', 'Designed for collectors who appreciate mechanical depth, the Obsidian Open-Heart reveals its rhythmic balance wheel through a rose-gold framed aperture. Customize your strap material, colorway, and bezel finish.', 799.00, 1099.00, 'CW-OH-101', 24, true, true, '{"Case Diameter":"40 mm","Water Resistance":"5 ATM","Crystal":"Domed Mineral Sapphire Coat","Movement":"Caliber CW-21 Automatic Look"}'::jsonb),
  ('00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-000000000301', 'Sovereign Chronograph', 'sovereign-chronograph', 'Fluted steel bezel chronograph with triple precision subdials.', 'Built around a bold 42mm surgical-grade steel case with a knurled fluted bezel, the Sovereign Chronograph pairs crisp subdial symmetry with bespoke dial and strap options.', 799.00, 1199.00, 'CW-CH-204', 18, true, true, '{"Case Diameter":"42 mm","Water Resistance":"10 ATM","Crystal":"Anti-Reflective Sapphire","Movement":"Precision Japanese Quartz Chrono"}'::jsonb),
  ('00000000-0000-4000-8000-000000000603', '00000000-0000-4000-8000-000000000303', 'Regency Burgundy', 'regency-burgundy', 'Deep crimson sunburst dial encased in brushed gold.', 'Our signature dress timepiece celebrates rich burgundy horology. Tailored with a slim 8.5mm profile, luminous gold hands, and interchangeable calfskin straps.', 799.00, 999.00, 'CW-RG-309', 15, true, true, '{"Case Diameter":"39 mm","Water Resistance":"3 ATM","Crystal":"Scratch-Resistant Sapphire","Movement":"Slim Swiss Ronda Quartz"}'::jsonb),
  ('00000000-0000-4000-8000-000000000604', '00000000-0000-4000-8000-000000000304', 'Nordic Ivory Minimal', 'nordic-ivory-minimal', 'Porcelain ivory dial with thermally blued hands and navy strap.', 'Quiet confidence in every millimeter. The Nordic Ivory Minimal pairs an ultra-clean porcelain face with brushed titanium comfort.', 899.00, NULL, 'CW-NM-412', 30, true, true, '{"Case Diameter":"38 mm","Water Resistance":"5 ATM","Crystal":"Flat Sapphire","Movement":"High-Torque Quartz"}'::jsonb),
  ('00000000-0000-4000-8000-000000000605', '00000000-0000-4000-8000-000000000302', 'Atelier Noir Rose', 'atelier-noir-rose', 'Exhibition skeleton dial paired with hand-stitched black leather.', 'A collector favorite combining deep matte black casework with warm rose-gold gears and customizable strap textures.', 1199.00, 1499.00, 'CW-AN-501', 12, true, true, '{"Case Diameter":"41 mm","Water Resistance":"5 ATM","Crystal":"Sapphire Front & Back","Movement":"Open-Heart Automatic"}'::jsonb),
  ('00000000-0000-4000-8000-000000000606', '00000000-0000-4000-8000-000000000301', 'Monarch Steel Chrono', 'monarch-steel-chrono', 'Architectural silver bezel with high-contrast black chronograph face.', 'Engineered for everyday versatility, the Monarch Steel Chrono lets you swap strap finishes and dial colors before assembly.', 1299.00, NULL, 'CW-MS-602', 9, true, true, '{"Case Diameter":"42 mm","Water Resistance":"10 ATM","Crystal":"Sapphire Crystal","Movement":"Chronograph Quartz"}'::jsonb)
ON CONFLICT (slug) DO NOTHING;

-- 8. Product Images
INSERT INTO public.product_images (id, product_id, image_url, alt_text, is_primary, sort_order)
VALUES
  ('00000000-0000-4000-8000-000000000701', '00000000-0000-4000-8000-000000000601', '/images/watch-openheart.jpg', 'Obsidian Open-Heart wristwatch front view', true, 1),
  ('00000000-0000-4000-8000-000000000702', '00000000-0000-4000-8000-000000000602', '/images/watch-chronograph.jpg', 'Sovereign Chronograph wristwatch front view', true, 1),
  ('00000000-0000-4000-8000-000000000703', '00000000-0000-4000-8000-000000000603', '/images/watch-heritage-burgundy.jpg', 'Regency Burgundy wristwatch front view', true, 1),
  ('00000000-0000-4000-8000-000000000704', '00000000-0000-4000-8000-000000000604', '/images/watch-minimal-ivory.jpg', 'Nordic Ivory Minimal wristwatch front view', true, 1),
  ('00000000-0000-4000-8000-000000000705', '00000000-0000-4000-8000-000000000605', '/images/watch-openheart.jpg', 'Atelier Noir Rose wristwatch', true, 1),
  ('00000000-0000-4000-8000-000000000706', '00000000-0000-4000-8000-000000000606', '/images/watch-chronograph.jpg', 'Monarch Steel Chrono wristwatch', true, 1)
ON CONFLICT (id) DO NOTHING;

-- 9. Product Customizations (distinct groups assigned per watch)
INSERT INTO public.product_customizations (id, product_id, group_id, is_required_override, sort_order)
VALUES
  ('00000000-0000-4000-8000-000000000801', '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000401', true, 1),
  ('00000000-0000-4000-8000-000000000802', '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000402', true, 2),
  ('00000000-0000-4000-8000-000000000803', '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000404', false, 3),
  ('00000000-0000-4000-8000-000000000804', '00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-000000000401', true, 1),
  ('00000000-0000-4000-8000-000000000805', '00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-000000000403', true, 2),
  ('00000000-0000-4000-8000-000000000806', '00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-000000000404', false, 3),
  ('00000000-0000-4000-8000-000000000807', '00000000-0000-4000-8000-000000000603', '00000000-0000-4000-8000-000000000402', true, 1),
  ('00000000-0000-4000-8000-000000000808', '00000000-0000-4000-8000-000000000603', '00000000-0000-4000-8000-000000000403', true, 2),
  ('00000000-0000-4000-8000-000000000809', '00000000-0000-4000-8000-000000000604', '00000000-0000-4000-8000-000000000401', true, 1),
  ('00000000-0000-4000-8000-000000000810', '00000000-0000-4000-8000-000000000604', '00000000-0000-4000-8000-000000000402', true, 2),
  ('00000000-0000-4000-8000-000000000811', '00000000-0000-4000-8000-000000000605', '00000000-0000-4000-8000-000000000401', true, 1),
  ('00000000-0000-4000-8000-000000000812', '00000000-0000-4000-8000-000000000606', '00000000-0000-4000-8000-000000000403', true, 1),
  ('00000000-0000-4000-8000-000000000813', '00000000-0000-4000-8000-000000000606', '00000000-0000-4000-8000-000000000402', true, 2)
ON CONFLICT (product_id, group_id) DO NOTHING;

-- 10. Collections (matching the 3 Canva PDF Hero Watch bands)
INSERT INTO public.collections (id, title, slug, subtitle, description, modification_summary, image_url, cta_text, bg_style, featured_product_id, is_active, sort_order)
VALUES
  (
    '00000000-0000-4000-8000-000000000901',
    'SOVEREIGN CHRONOGRAPH',
    'sovereign-chronograph',
    'Fluted Steel Edition',
    'Precision triple-subdial architecture crafted with a knurled steel bezel and bold monochrome contrast.',
    'Custom modifications available: Dial colorways, Italian or alligator-embossed straps, steel mesh weave, and 18K rose-gold accents.',
    '/images/watch-chronograph.jpg',
    'Discover more',
    '{"type":"gradient","from":"#EC8A8A","via":"#F8D4D4","to":"#FFFFFF","direction":"90deg","textColor":"#111111"}'::jsonb,
    '00000000-0000-4000-8000-000000000602',
    true,
    1
  ),
  (
    '00000000-0000-4000-8000-000000000902',
    'OBSIDIAN OPEN-HEART',
    'obsidian-open-heart',
    'Atelier Skeleton Series',
    'Exposed rose-gold balance mechanics framed inside a sculpted matte-black case.',
    'Custom modifications available: Strap leather grade, cognac or midnight strap shades, and rose-gold or brushed steel hardware.',
    '/images/watch-openheart.jpg',
    'Discover more',
    '{"type":"gradient","from":"#D5FDE6","via":"#F2F2F1","to":"#C4C0BA","direction":"90deg","textColor":"#111111"}'::jsonb,
    '00000000-0000-4000-8000-000000000601',
    true,
    2
  ),
  (
    '00000000-0000-4000-8000-000000000903',
    'REGENCY HERITAGE',
    'regency-heritage',
    'Signature Sunburst Dress',
    'Ultra-slim dress proportions finished with our hallmark burgundy sunray dial and warm brushed gold.',
    'Custom modifications available: Sunburst burgundy or porcelain ivory dials, hand-stitched cognac or obsidian calfskin straps.',
    '/images/watch-heritage-burgundy.jpg',
    'Discover more',
    '{"type":"gradient","from":"#B9FBC0","via":"#FFFFFF","to":"#CFD6FF","direction":"90deg","textColor":"#111111"}'::jsonb,
    '00000000-0000-4000-8000-000000000603',
    true,
    3
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.collection_products (collection_id, product_id, sort_order)
VALUES
  ('00000000-0000-4000-8000-000000000901', '00000000-0000-4000-8000-000000000602', 1),
  ('00000000-0000-4000-8000-000000000901', '00000000-0000-4000-8000-000000000606', 2),
  ('00000000-0000-4000-8000-000000000902', '00000000-0000-4000-8000-000000000601', 1),
  ('00000000-0000-4000-8000-000000000902', '00000000-0000-4000-8000-000000000605', 2),
  ('00000000-0000-4000-8000-000000000903', '00000000-0000-4000-8000-000000000603', 1),
  ('00000000-0000-4000-8000-000000000903', '00000000-0000-4000-8000-000000000604', 2)
ON CONFLICT DO NOTHING;

-- 11. Sample Demo Order for Guest Tracking Verification (CW-2026-1001)
INSERT INTO public.orders (
  id, order_number, user_id, customer_email, customer_name, customer_phone,
  shipping_address, subtotal, shipping_fee, total_amount, status, payment_status, payment_method, notes
) VALUES (
  '00000000-0000-4000-8000-000000001001',
  'CW-2026-1001',
  NULL,
  'aarav@example.com',
  'Aarav Mehta',
  '+91 98765 43210',
  '{"fullName":"Aarav Mehta","phone":"+91 98765 43210","line1":"18 Indiranagar 12th Main","line2":"Near 100ft Road","city":"Bengaluru","state":"Karnataka","postalCode":"560038","country":"India"}'::jsonb,
  1049.00,
  0.00,
  1049.00,
  'crafting',
  'unpaid',
  'Cash on Delivery / Manual Confirmation',
  'Please gift wrap in burgundy box.'
)
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO public.order_items (
  id, order_id, product_id, product_name_snapshot, product_image_snapshot,
  base_price_snapshot, unit_price_snapshot, quantity, line_total
) VALUES (
  '00000000-0000-4000-8000-000000001101',
  '00000000-0000-4000-8000-000000001001',
  '00000000-0000-4000-8000-000000000601',
  'Obsidian Open-Heart',
  '/images/watch-openheart.jpg',
  799.00,
  1049.00,
  1,
  1049.00
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.order_item_customizations (
  id, order_item_id, group_name_snapshot, option_name_snapshot, additional_price_snapshot
) VALUES
  ('00000000-0000-4000-8000-000000001201', '00000000-0000-4000-8000-000000001101', 'Strap Type', 'Alligator-Embossed Leather', 250.00),
  ('00000000-0000-4000-8000-000000001202', '00000000-0000-4000-8000-000000001101', 'Strap Color', 'Obsidian Black', 0.00)
ON CONFLICT (id) DO NOTHING;
