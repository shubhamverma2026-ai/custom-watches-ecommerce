import { supabase } from '../lib/supabase';
import type {
  Category,
  Collection,
  HeroBanner,
  HomepageSection,
  Product,
  ProductCustomization,
} from '../types';

export interface ShopFilterParams {
  query?: string;
  categorySlug?: string;
  inStockOnly?: boolean;
  sortBy?: 'featured' | 'price_asc' | 'price_desc' | 'newest';
  page?: number;
  pageSize?: number;
}

export interface ShopPaginatedResult {
  products: Product[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

export interface HomepageBundle {
  sections: HomepageSection[];
  banners: HeroBanner[];
  collections: Collection[];
  featuredProducts: Product[];
}

const PRODUCT_FULL_SELECT = `
  *,
  category:categories(*),
  images:product_images(*),
  customizations:product_customizations(
    *,
    group:customization_groups(
      *,
      options:customization_options(*)
    )
  )
`;

const PRODUCT_CARD_SELECT = `
  *,
  category:categories(*),
  images:product_images(*),
  customizations:product_customizations(id, group_id)
`;

function sortProductRelations(raw: Product): Product {
  const images = [...(raw.images || [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.sort_order - b.sort_order;
  });

  const customizations: ProductCustomization[] = [...(raw.customizations || [])]
    .filter((pc) => !pc.group || pc.group.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((pc) => ({
      ...pc,
      group: pc.group
        ? {
            ...pc.group,
            options: [...(pc.group.options || [])]
              .filter((o) => o.is_active)
              .sort((a, b) => a.sort_order - b.sort_order),
          }
        : undefined,
    }));

  return {
    ...raw,
    base_price: Number(raw.base_price),
    compare_at_price:
      raw.compare_at_price !== null ? Number(raw.compare_at_price) : null,
    images,
    customizations: customizations.map((pc) => ({
      ...pc,
      group: pc.group
        ? {
            ...pc.group,
            options: (pc.group.options || []).map((o) => ({
              ...o,
              additional_price: Number(o.additional_price),
            })),
          }
        : undefined,
    })),
  };
}

export async function getHomepageData(): Promise<HomepageBundle> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const [secRes, banRes, colRes, prodRes] = await Promise.all([
    supabase
      .from('homepage_sections')
      .select('*')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('hero_banners')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('collections')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('products')
      .select(PRODUCT_CARD_SELECT)
      .eq('is_active', true)
      .eq('is_featured', true)
      .order('created_at', { ascending: false }),
  ]);

  if (secRes.error) throw secRes.error;
  if (banRes.error) throw banRes.error;
  if (colRes.error) throw colRes.error;
  if (prodRes.error) throw prodRes.error;

  return {
    sections: (secRes.data || []) as HomepageSection[],
    banners: (banRes.data || []) as HeroBanner[],
    collections: (colRes.data || []) as Collection[],
    featuredProducts: ((prodRes.data || []) as Product[]).map(sortProductRelations),
  };
}

export async function getActiveCategories(): Promise<Category[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) throw error;
  return (data || []) as Category[];
}

export async function getCollectionBySlug(slug: string): Promise<Collection | null> {
  if (!supabase) return null;

  const { data: col, error } = await supabase
    .from('collections')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw error;
  if (!col) return null;

  let featuredProduct: Product | null = null;
  if (col.featured_product_id) {
    const { data: fp } = await supabase
      .from('products')
      .select(PRODUCT_FULL_SELECT)
      .eq('id', col.featured_product_id)
      .eq('is_active', true)
      .maybeSingle();
    if (fp) featuredProduct = sortProductRelations(fp as Product);
  }

  const { data: linkedRows } = await supabase
    .from('collection_products')
    .select(`sort_order, product:products(${PRODUCT_CARD_SELECT})`)
    .eq('collection_id', col.id)
    .order('sort_order', { ascending: true });

  const products: Product[] = (linkedRows || [])
    .map((row) => (row as unknown as { product: Product | null }).product)
    .filter((p): p is Product => Boolean(p && p.is_active))
    .map(sortProductRelations);

  return {
    ...(col as Collection),
    featured_product: featuredProduct,
    products,
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_FULL_SELECT)
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw error;
  return data ? sortProductRelations(data as Product) : null;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (!supabase || ids.length === 0) return [];
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_FULL_SELECT)
    .in('id', ids)
    .eq('is_active', true);

  if (error) throw error;
  return ((data || []) as Product[]).map(sortProductRelations);
}

export async function getRelatedProducts(
  product: Product,
  limit = 3,
): Promise<Product[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_CARD_SELECT)
    .eq('is_active', true)
    .neq('id', product.id)
    .order('is_featured', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return ((data || []) as Product[]).map(sortProductRelations);
}

export async function getFilteredProducts(
  params: ShopFilterParams,
): Promise<ShopPaginatedResult> {
  if (!supabase) {
    return { products: [], totalCount: 0, totalPages: 1, currentPage: 1 };
  }

  const {
    query = '',
    categorySlug = '',
    inStockOnly = false,
    sortBy = 'featured',
    page = 1,
    pageSize = 4,
  } = params;

  let categoryIdFilter: string | null = null;
  if (categorySlug) {
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', categorySlug)
      .maybeSingle();
    if (!cat) {
      return { products: [], totalCount: 0, totalPages: 1, currentPage: 1 };
    }
    categoryIdFilter = cat.id;
  }

  let dbQuery = supabase
    .from('products')
    .select(PRODUCT_CARD_SELECT, { count: 'exact' })
    .eq('is_active', true);

  if (categoryIdFilter) {
    dbQuery = dbQuery.eq('category_id', categoryIdFilter);
  }
  if (inStockOnly) {
    dbQuery = dbQuery.gt('stock_quantity', 0);
  }

  const q = query.trim();
  if (q) {
    dbQuery = dbQuery.or(
      `name.ilike.%${q}%,short_description.ilike.%${q}%,sku.ilike.%${q}%`,
    );
  }

  switch (sortBy) {
    case 'price_asc':
      dbQuery = dbQuery.order('base_price', { ascending: true });
      break;
    case 'price_desc':
      dbQuery = dbQuery.order('base_price', { ascending: false });
      break;
    case 'newest':
      dbQuery = dbQuery.order('created_at', { ascending: false });
      break;
    case 'featured':
    default:
      dbQuery = dbQuery
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });
      break;
  }

  const from = (Math.max(1, page) - 1) * pageSize;
  const to = from + pageSize - 1;
  dbQuery = dbQuery.range(from, to);

  const { data, count, error } = await dbQuery;
  if (error) throw error;

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  return {
    products: ((data || []) as Product[]).map(sortProductRelations),
    totalCount,
    totalPages,
    currentPage,
  };
}
