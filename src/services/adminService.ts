import { supabase } from '../lib/supabase';
import type {
  Category,
  Collection,
  CustomizationGroup,
  CustomizationOption,
  DialConfig,
  HeroBanner,
  HomepageSection,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  SiteSettings,
} from '../types';

export interface AdminDashboardStats {
  total_products: number;
  active_products: number;
  out_of_stock_products: number;
  total_orders: number;
  pending_orders: number;
  total_revenue: number;
}

function requireClient() {
  if (!supabase) throw new Error('Supabase client is not configured.');
  return supabase;
}

export async function fetchAllAdminData() {
  const sb = requireClient();

  const [
    catRes,
    prodRes,
    colRes,
    banRes,
    grpRes,
    secRes,
    ordRes,
    setRes,
    statsRes,
  ] = await Promise.all([
    sb.from('categories').select('*').order('sort_order', { ascending: true }),
    sb
      .from('products')
      .select(
        `*, category:categories(*), images:product_images(*), customizations:product_customizations(*, group:customization_groups(*, options:customization_options(*)))`,
      )
      .order('created_at', { ascending: false }),
    sb.from('collections').select('*').order('sort_order', { ascending: true }),
    sb.from('hero_banners').select('*').order('sort_order', { ascending: true }),
    sb
      .from('customization_groups')
      .select('*, options:customization_options(*)')
      .order('created_at', { ascending: true }),
    sb.from('homepage_sections').select('*').order('sort_order', { ascending: true }),
    sb
      .from('orders')
      .select('*, items:order_items(*, customizations:order_item_customizations(*))')
      .order('created_at', { ascending: false }),
    sb.from('site_settings').select('*').eq('id', 1).maybeSingle(),
    sb.rpc('get_admin_dashboard_stats'),
  ]);

  if (catRes.error) throw catRes.error;
  if (prodRes.error) throw prodRes.error;
  if (colRes.error) throw colRes.error;
  if (banRes.error) throw banRes.error;
  if (grpRes.error) throw grpRes.error;
  if (secRes.error) throw secRes.error;
  if (ordRes.error) throw ordRes.error;
  if (setRes.error) throw setRes.error;

  const products = ((prodRes.data || []) as Product[]).map((p) => ({
    ...p,
    base_price: Number(p.base_price),
    compare_at_price: p.compare_at_price !== null ? Number(p.compare_at_price) : null,
  }));

  const groups = ((grpRes.data || []) as CustomizationGroup[]).map((g) => ({
    ...g,
    options: (g.options || [])
      .map((o) => ({ ...o, additional_price: Number(o.additional_price) }))
      .sort((a, b) => a.sort_order - b.sort_order),
  }));

  return {
    categories: (catRes.data || []) as Category[],
    products,
    collections: (colRes.data || []) as Collection[],
    banners: (banRes.data || []) as HeroBanner[],
    customizationGroups: groups,
    homepageSections: (secRes.data || []) as HomepageSection[],
    orders: (ordRes.data || []) as Order[],
    siteSettings: (setRes.data as SiteSettings | null) ?? null,
    stats: (statsRes.data as AdminDashboardStats | null) ?? null,
  };
}

export async function saveProductDb(
  existingId: string | null,
  payload: {
    name: string;
    slug: string;
    category_id: string | null;
    sku: string;
    base_price: number;
    compare_at_price: number | null;
    stock_quantity: number;
    short_description: string | null;
    description: string | null;
    is_active: boolean;
    is_featured: boolean;
    image_url: string;
    assignedGroupIds: string[];
    dial_config?: DialConfig;
  },
) {
  const sb = requireClient();

  const row = {
    name: payload.name,
    slug: payload.slug,
    category_id: payload.category_id,
    sku: payload.sku,
    base_price: payload.base_price,
    compare_at_price: payload.compare_at_price,
    stock_quantity: payload.stock_quantity,
    short_description: payload.short_description,
    description: payload.description,
    is_active: payload.is_active,
    is_featured: payload.is_featured,
    ...(payload.dial_config ? { dial_config: payload.dial_config } : {}),
  };

  let productId = existingId;
  if (existingId) {
    const { error } = await sb.from('products').update(row).eq('id', existingId);
    if (error) throw error;
  } else {
    const { data, error } = await sb
      .from('products')
      .insert(row)
      .select('id')
      .single();
    if (error) throw error;
    productId = data.id as string;
  }

  // Sync primary image
  if (productId && payload.image_url) {
    await sb.from('product_images').delete().eq('product_id', productId);
    const { error: imgErr } = await sb.from('product_images').insert({
      product_id: productId,
      image_url: payload.image_url,
      alt_text: payload.name,
      is_primary: true,
      sort_order: 1,
    });
    if (imgErr) throw imgErr;
  }

  // Sync assigned customization groups
  if (productId) {
    await sb.from('product_customizations').delete().eq('product_id', productId);
    if (payload.assignedGroupIds.length > 0) {
      const { error: pcErr } = await sb.from('product_customizations').insert(
        payload.assignedGroupIds.map((gid, idx) => ({
          product_id: productId,
          group_id: gid,
          sort_order: idx + 1,
        })),
      );
      if (pcErr) throw pcErr;
    }
  }
}

export async function toggleProductActiveDb(productId: string, isActive: boolean) {
  const sb = requireClient();
  const { error } = await sb
    .from('products')
    .update({ is_active: isActive })
    .eq('id', productId);
  if (error) throw error;
}

export async function deleteProductDb(productId: string) {
  const sb = requireClient();
  const { error } = await sb.from('products').delete().eq('id', productId);
  if (error) throw error;
}

export async function saveCollectionDb(
  existingId: string | null,
  row: Omit<Collection, 'id' | 'featured_product' | 'products' | 'created_at' | 'updated_at'>,
) {
  const sb = requireClient();
  if (existingId) {
    const { error } = await sb.from('collections').update(row).eq('id', existingId);
    if (error) throw error;
  } else {
    const { error } = await sb.from('collections').insert(row);
    if (error) throw error;
  }
}

export async function deleteCollectionDb(id: string) {
  const sb = requireClient();
  const { error } = await sb.from('collections').delete().eq('id', id);
  if (error) throw error;
}

export async function reorderCollectionsDb(ordered: Collection[]) {
  const sb = requireClient();
  await Promise.all(
    ordered.map((c, idx) =>
      sb.from('collections').update({ sort_order: idx + 1 }).eq('id', c.id),
    ),
  );
}

export async function saveBannerDb(
  existingId: string | null,
  row: Omit<HeroBanner, 'id' | 'created_at' | 'updated_at'>,
) {
  const sb = requireClient();
  if (existingId) {
    const { error } = await sb.from('hero_banners').update(row).eq('id', existingId);
    if (error) throw error;
  } else {
    const { error } = await sb.from('hero_banners').insert(row);
    if (error) throw error;
  }
}

export async function deleteBannerDb(id: string) {
  const sb = requireClient();
  const { error } = await sb.from('hero_banners').delete().eq('id', id);
  if (error) throw error;
}

export async function reorderBannersDb(ordered: HeroBanner[]) {
  const sb = requireClient();
  await Promise.all(
    ordered.map((b, idx) =>
      sb.from('hero_banners').update({ sort_order: idx + 1 }).eq('id', b.id),
    ),
  );
}

export async function saveCustomizationGroupDb(
  existingId: string | null,
  row: Omit<CustomizationGroup, 'id' | 'options'>,
) {
  const sb = requireClient();
  if (existingId) {
    const { error } = await sb
      .from('customization_groups')
      .update(row)
      .eq('id', existingId);
    if (error) throw error;
  } else {
    const { error } = await sb.from('customization_groups').insert(row);
    if (error) throw error;
  }
}

export async function deleteCustomizationGroupDb(id: string) {
  const sb = requireClient();
  const { error } = await sb.from('customization_groups').delete().eq('id', id);
  if (error) throw error;
}

export async function saveCustomizationOptionDb(
  existingId: string | null,
  row: Omit<CustomizationOption, 'id'>,
) {
  const sb = requireClient();
  if (existingId) {
    const { error } = await sb
      .from('customization_options')
      .update(row)
      .eq('id', existingId);
    if (error) throw error;
  } else {
    const { error } = await sb.from('customization_options').insert(row);
    if (error) throw error;
  }
}

export async function deleteCustomizationOptionDb(id: string) {
  const sb = requireClient();
  const { error } = await sb.from('customization_options').delete().eq('id', id);
  if (error) throw error;
}

export async function updateHomepageSectionDb(
  id: string,
  updates: Partial<Pick<HomepageSection, 'title' | 'subtitle' | 'bg_style' | 'is_visible' | 'sort_order'>>,
) {
  const sb = requireClient();
  const { error } = await sb
    .from('homepage_sections')
    .update(updates)
    .eq('id', id);
  if (error) throw error;
}

export async function reorderHomepageSectionsDb(ordered: HomepageSection[]) {
  const sb = requireClient();
  await Promise.all(
    ordered.map((sec, idx) =>
      sb.from('homepage_sections').update({ sort_order: idx + 1 }).eq('id', sec.id),
    ),
  );
}

export async function updateOrderStatusDb(
  orderId: string,
  status: OrderStatus,
  paymentStatus?: PaymentStatus,
) {
  const sb = requireClient();
  const updatePayload: { status: OrderStatus; payment_status?: PaymentStatus } = {
    status,
  };
  if (paymentStatus) updatePayload.payment_status = paymentStatus;
  const { error } = await sb.from('orders').update(updatePayload).eq('id', orderId);
  if (error) throw error;
}

export async function updateSiteSettingsDb(settings: SiteSettings) {
  const sb = requireClient();
  const { error } = await sb
    .from('site_settings')
    .update({
      brand_name: settings.brand_name,
      logo_url: settings.logo_url,
      tagline: settings.tagline,
      currency_code: settings.currency_code,
      currency_symbol: settings.currency_symbol,
      contact_email: settings.contact_email,
      contact_phone: settings.contact_phone,
      contact_address: settings.contact_address,
      social_links: settings.social_links,
      footer_links: settings.footer_links,
      policy_links: settings.policy_links,
      copyright_text: settings.copyright_text,
      seo_title: settings.seo_title,
      seo_description: settings.seo_description,
      seo_image_url: settings.seo_image_url,
    })
    .eq('id', 1);
  if (error) throw error;
}
