export type UserRole = 'customer' | 'admin';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Profile {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
  role: UserRole;
  default_shipping_address: ShippingAddress | null;
  created_at: string;
  updated_at: string;
}

export interface BgStyle {
  type: 'gradient' | 'solid';
  from: string;
  via?: string;
  to: string;
  direction?: string;
  textColor?: string;
}

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface SocialLinkItem {
  platform: 'instagram' | 'facebook' | 'youtube' | 'twitter' | 'whatsapp';
  label: string;
  url: string;
}

export interface SiteSettings {
  id: number;
  brand_name: string;
  logo_url: string | null;
  tagline: string;
  currency_code: string;
  currency_symbol: string;
  contact_email: string;
  contact_phone: string;
  contact_address: string;
  social_links: SocialLinkItem[];
  footer_links: NavLinkItem[];
  policy_links: NavLinkItem[];
  copyright_text: string;
  seo_title: string;
  seo_description: string;
  seo_image_url: string | null;
  updated_at: string;
}

export type HomepageSectionKey =
  | 'hero_carousel'
  | 'collections_header'
  | 'collections_list'
  | 'discover_style'
  | 'testimonials';

export interface HomepageSection {
  id: string;
  section_key: HomepageSectionKey;
  title: string | null;
  subtitle: string | null;
  bg_style: BgStyle | null;
  is_visible: boolean;
  sort_order: number;
  updated_at: string;
}

export interface HeroBanner {
  id: string;
  heading: string;
  subheading: string | null;
  discount_text: string | null;
  cta_text: string;
  cta_link: string;
  image_url: string;
  mobile_image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
}

export interface CustomizationOption {
  id: string;
  group_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  swatch_hex: string | null;
  additional_price: number;
  is_active: boolean;
  sort_order: number;
}

export interface CustomizationGroup {
  id: string;
  name: string;
  display_title: string;
  description: string | null;
  selection_type: 'single' | 'multiple';
  is_required: boolean;
  is_active: boolean;
  options?: CustomizationOption[];
}

export interface ProductCustomization {
  id: string;
  product_id: string;
  group_id: string;
  is_required_override: boolean | null;
  sort_order: number;
  group?: CustomizationGroup;
}

export type WatchHandsStyle = 'silver' | 'gold' | 'rose-gold' | 'dark' | 'white' | 'none';
export type DialFrameShape = 'circle' | 'rounded-square';

export interface DialConfig {
  allow_custom_photo: boolean;
  additional_price: number;
  center_x_pct: number;
  center_y_pct: number;
  size_pct: number;
  hands_style: WatchHandsStyle;
  frame_shape?: DialFrameShape;
  corner_radius_pct?: number;
}

export interface CustomDialDesign {
  /** Cropped circular dial artwork ready for preview, cart persistence, and print upload */
  previewDataUrl: string;
  /** Original uploaded image data URL so customer can re-adjust crop/pan smoothly */
  sourceDataUrl?: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  showHands: boolean;
  additionalPrice: number;
  configHash: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  category?: Category | null;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  base_price: number;
  compare_at_price: number | null;
  sku: string;
  stock_quantity: number;
  is_active: boolean;
  is_featured: boolean;
  specifications: Record<string, string> | null;
  dial_config?: DialConfig | null;
  images?: ProductImage[];
  customizations?: ProductCustomization[];
  created_at: string;
  updated_at: string;
}

export interface Collection {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string | null;
  modification_summary: string | null;
  image_url: string;
  cta_text: string;
  bg_style: BgStyle;
  featured_product_id: string | null;
  featured_product?: Product | null;
  products?: Product[];
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface SelectedCustomization {
  group_id: string;
  group_name: string;
  option_id: string;
  option_name: string;
  additional_price: number;
  swatch_hex?: string | null;
}

export interface CartItem {
  id: string;
  product_id: string;
  product_name: string;
  product_slug: string;
  product_image: string;
  base_price: number;
  quantity: number;
  selected_customizations: SelectedCustomization[];
  custom_dial?: CustomDialDesign | null;
  configuration_hash: string;
  unit_price: number;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'crafting'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded';

export interface OrderItemCustomization {
  id: string;
  group_name_snapshot: string;
  option_name_snapshot: string;
  additional_price_snapshot: number;
}

export interface OrderItem {
  id: string;
  product_id: string | null;
  product_name_snapshot: string;
  product_image_snapshot: string | null;
  base_price_snapshot: number;
  unit_price_snapshot: number;
  quantity: number;
  line_total: number;
  custom_dial_image_url?: string | null;
  custom_dial_config?: {
    zoom?: number;
    offsetX?: number;
    offsetY?: number;
    rotation?: number;
  } | null;
  custom_dial_price_snapshot?: number;
  customizations?: OrderItemCustomization[];
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_email: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: ShippingAddress;
  subtotal: number;
  shipping_fee: number;
  total_amount: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: string;
  payment_reference: string | null;
  notes: string | null;
  items?: OrderItem[];
  created_at: string;
  updated_at: string;
}

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  variant: ToastVariant;
}
