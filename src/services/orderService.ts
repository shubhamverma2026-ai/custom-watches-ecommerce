import { supabase } from '../lib/supabase';
import type { CartItem, Order, ShippingAddress } from '../types';
import { uploadCustomerDialImage } from './storageService';

export interface PlaceOrderInput {
  userId?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  notes?: string;
  items: CartItem[];
}

export function calculateShippingFee(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= 1500 ? 0 : 99;
}

/**
 * Creates an order via the server-side `place_order` PostgreSQL RPC.
 * All base prices, modification charges, shipping, and stock decrements
 * are calculated and enforced atomically in Postgres.
 */
export async function createOrder(input: PlaceOrderInput): Promise<Order> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const rpcItems = await Promise.all(
    input.items.map(async (item) => {
      let customDialImageUrl: string | null = null;
      if (item.custom_dial?.previewDataUrl) {
        if (!input.userId) {
          throw new Error('Please sign in to upload your custom dial artwork.');
        }
        customDialImageUrl = await uploadCustomerDialImage(
          item.custom_dial.previewDataUrl,
          input.userId,
        );
      }

      return {
        product_id: item.product_id,
        quantity: item.quantity,
        option_ids: item.selected_customizations.map((c) => c.option_id),
        custom_dial_image_url: customDialImageUrl,
        custom_dial_config: item.custom_dial
          ? {
              zoom: item.custom_dial.zoom,
              offsetX: item.custom_dial.offsetX,
              offsetY: item.custom_dial.offsetY,
              rotation: item.custom_dial.rotation,
            }
          : null,
      };
    }),
  );

  const { data, error } = await supabase.rpc('place_order', {
    p_customer_name: input.customerName.trim(),
    p_customer_email: input.customerEmail.trim(),
    p_customer_phone: input.customerPhone.trim(),
    p_shipping_address: input.shippingAddress,
    p_payment_method: input.paymentMethod,
    p_notes: input.notes?.trim() || null,
    p_items: rpcItems,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data as Order;
}

/**
 * Claims any unowned guest orders whose email matches the signed-in user's verified email,
 * then fetches all orders belonging to the authenticated customer.
 */
export async function getUserOrders(userId: string): Promise<Order[]> {
  if (!supabase || !userId) return [];

  await supabase.rpc('claim_my_orders');

  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      items:order_items(
        *,
        customizations:order_item_customizations(*)
      )
    `,
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as Order[];
}

/**
 * Verifies and fetches a single guest order via the rate-limited
 * `track_order_public` PostgreSQL RPC.
 */
export async function trackGuestOrder(
  orderNumber: string,
  email: string,
): Promise<Order | null> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const { data, error } = await supabase.rpc('track_order_public', {
    p_order_number: orderNumber.trim(),
    p_email: email.trim(),
  });

  if (error) {
    throw new Error(error.message);
  }

  return (data as Order | null) ?? null;
}
