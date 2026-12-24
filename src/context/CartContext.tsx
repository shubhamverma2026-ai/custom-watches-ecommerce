import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { computeConfigurationHash, computeUnitPrice } from '../lib/formatters';
import { supabase } from '../lib/supabase';
import type { CartItem, CustomDialDesign, SelectedCustomization } from '../types';
import { useAuth } from './AuthContext';

const CART_STORAGE_KEY = 'cw_cart_v1';
const WISHLIST_STORAGE_KEY = 'cw_wishlist_v1';

interface AddToCartPayload {
  product_id: string;
  product_name: string;
  product_slug: string;
  product_image: string;
  base_price: number;
  quantity?: number;
  selected_customizations: SelectedCustomization[];
  custom_dial?: CustomDialDesign | null;
}

interface CartContextValue {
  items: CartItem[];
  wishlistIds: string[];
  itemCount: number;
  wishlistCount: number;
  subtotal: number;
  addItem: (payload: AddToCartPayload) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => boolean;
  isInWishlist: (productId: string) => boolean;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>(() => readStorage<CartItem[]>(CART_STORAGE_KEY, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStorage<string[]>(WISHLIST_STORAGE_KEY, []),
  );

  useEffect(() => {
    try {
      // Persist cropped previewDataUrl (~40KB) without duplicating full 1200px sourceDataUrl
      const compactItems = items.map((item) =>
        item.custom_dial?.sourceDataUrl
          ? {
              ...item,
              custom_dial: {
                ...item.custom_dial,
                sourceDataUrl: undefined,
              },
            }
          : item,
      );
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compactItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  // Sync wishlist with Supabase `wishlists` table when customer is authenticated
  useEffect(() => {
    if (!supabase || !user) return;
    const sb = supabase;
    let active = true;

    async function syncWishlist() {
      const { data, error } = await sb
        .from('wishlists')
        .select('product_id')
        .eq('user_id', user!.id);

      if (error || !active) return;
      const remoteIds = (data || []).map((row) => row.product_id as string);
      const localOnly = wishlistIds.filter((id) => !remoteIds.includes(id));

      if (localOnly.length > 0) {
        await sb.from('wishlists').upsert(
          localOnly.map((pid) => ({ user_id: user!.id, product_id: pid })),
          { onConflict: 'user_id,product_id' },
        );
      }

      const merged = Array.from(new Set([...remoteIds, ...localOnly]));
      if (active) setWishlistIds(merged);
    }

    void syncWishlist();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Ensure authenticated user has a `carts` row and persist current cart snapshot
  const syncCartToDb = useCallback(
    async (nextItems: CartItem[]) => {
      if (!supabase || !user) return;
      try {
        const { data: cartRow } = await supabase
          .from('carts')
          .upsert({ user_id: user.id }, { onConflict: 'user_id' })
          .select('id')
          .single();

        if (!cartRow) return;

        await supabase.from('cart_items').delete().eq('cart_id', cartRow.id);

        for (const item of nextItems) {
          const { data: insertedItem } = await supabase
            .from('cart_items')
            .insert({
              cart_id: cartRow.id,
              product_id: item.product_id,
              quantity: item.quantity,
              configuration_hash: item.configuration_hash,
              custom_dial_data: item.custom_dial
                ? {
                    zoom: item.custom_dial.zoom,
                    offsetX: item.custom_dial.offsetX,
                    offsetY: item.custom_dial.offsetY,
                    rotation: item.custom_dial.rotation,
                  }
                : null,
            })
            .select('id')
            .single();

          if (insertedItem && item.selected_customizations.length > 0) {
            await supabase.from('cart_item_customizations').insert(
              item.selected_customizations.map((c) => ({
                cart_item_id: insertedItem.id,
                group_id: c.group_id,
                option_id: c.option_id,
              })),
            );
          }
        }
      } catch {
        // Local cart remains functional even if background DB sync hits transient network error
      }
    },
    [user],
  );

  const addItem = useCallback(
    (payload: AddToCartPayload) => {
      const qty = Math.max(1, payload.quantity ?? 1);
      const customDial = payload.custom_dial
        ? {
            ...payload.custom_dial,
            sourceDataUrl: undefined,
          }
        : null;
      const configHash = computeConfigurationHash(
        payload.product_id,
        payload.selected_customizations,
        customDial?.configHash,
      );
      const unitPrice = computeUnitPrice(
        payload.base_price,
        payload.selected_customizations,
        customDial?.additionalPrice ?? 0,
      );

      setItems((prev) => {
        const existing = prev.find((item) => item.configuration_hash === configHash);
        const next = existing
          ? prev.map((item) =>
              item.configuration_hash === configHash
                ? { ...item, quantity: item.quantity + qty }
                : item,
            )
          : [
              ...prev,
              {
                id: `${configHash}::${Date.now()}`,
                product_id: payload.product_id,
                product_name: payload.product_name,
                product_slug: payload.product_slug,
                product_image: payload.product_image,
                base_price: payload.base_price,
                quantity: qty,
                selected_customizations: payload.selected_customizations,
                custom_dial: customDial,
                configuration_hash: configHash,
                unit_price: unitPrice,
              },
            ];
        void syncCartToDb(next);
        return next;
      });
    },
    [syncCartToDb],
  );

  const updateQuantity = useCallback(
    (itemId: string, quantity: number) => {
      setItems((prev) => {
        const next =
          quantity <= 0
            ? prev.filter((item) => item.id !== itemId)
            : prev.map((item) => (item.id === itemId ? { ...item, quantity } : item));
        void syncCartToDb(next);
        return next;
      });
    },
    [syncCartToDb],
  );

  const removeItem = useCallback(
    (itemId: string) => {
      setItems((prev) => {
        const next = prev.filter((item) => item.id !== itemId);
        void syncCartToDb(next);
        return next;
      });
    },
    [syncCartToDb],
  );

  const clearCart = useCallback(() => {
    setItems([]);
    void syncCartToDb([]);
  }, [syncCartToDb]);

  const toggleWishlist = useCallback(
    (productId: string): boolean => {
      const exists = wishlistIds.includes(productId);
      setWishlistIds((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId],
      );

      if (supabase && user) {
        if (exists) {
          void supabase
            .from('wishlists')
            .delete()
            .eq('user_id', user.id)
            .eq('product_id', productId);
        } else {
          void supabase
            .from('wishlists')
            .upsert({ user_id: user.id, product_id: productId }, { onConflict: 'user_id,product_id' });
        }
      }
      return !exists;
    },
    [wishlistIds, user],
  );

  const isInWishlist = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds],
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0),
    [items],
  );

  return (
    <CartContext.Provider
      value={{
        items,
        wishlistIds,
        itemCount,
        wishlistCount: wishlistIds.length,
        subtotal,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        toggleWishlist,
        isInWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
