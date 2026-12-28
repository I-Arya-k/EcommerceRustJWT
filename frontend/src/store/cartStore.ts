import { create } from "zustand";
import type { CartItem, DeliveryLocation, Product } from "../types";

const CART_KEY_PREFIX = "urbanmarket_cart_v2:";
const GUEST_CART_KEY = "urbanmarket_cart_guest_v2";
const CART_NAME_PREFIX = "urbanmarket_cart_name_v2:";
const GUEST_CART_NAME_KEY = "urbanmarket_cart_name_guest_v2";
export const DEFAULT_CART_NAME = "My Cart";

function storageKeyFor(email: string | null): string {
  return email ? `${CART_KEY_PREFIX}${email.toLowerCase()}` : GUEST_CART_KEY;
}

function nameKeyFor(email: string | null): string {
  return email ? `${CART_NAME_PREFIX}${email.toLowerCase()}` : GUEST_CART_NAME_KEY;
}

function readCartFromStorage(email: string | null): CartItem[] {
  try {
    const raw = window.localStorage.getItem(storageKeyFor(email));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function readCartNameFromStorage(email: string | null): string {
  try {
    const raw = window.localStorage.getItem(nameKeyFor(email));
    return raw && raw.trim() ? raw.trim() : DEFAULT_CART_NAME;
  } catch {
    return DEFAULT_CART_NAME;
  }
}

function writeCartToStorage(email: string | null, items: CartItem[]): void {
  try {
    window.localStorage.setItem(storageKeyFor(email), JSON.stringify(items));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

function writeCartNameToStorage(email: string | null, name: string): void {
  try {
    window.localStorage.setItem(nameKeyFor(email), name);
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

export function getMaxCartQuantity(item: Pick<Product, "stock">): number {
  if (typeof item.stock === "number" && Number.isFinite(item.stock)) {
    return Math.max(0, Math.floor(item.stock));
  }
  return Number.POSITIVE_INFINITY;
}

function mergeCartItems(base: CartItem[], incoming: CartItem[]): CartItem[] {
  if (incoming.length === 0) return base;
  const merged = base.map((item) => ({ ...item }));
  for (const inc of incoming) {
    const existing = merged.find((m) => m.id === inc.id);
    if (existing) {
      const nextStock = inc.stock ?? existing.stock;
      const maxQty = getMaxCartQuantity({ stock: nextStock });
      existing.stock = nextStock;
      existing.quantity = Math.min(maxQty, existing.quantity + inc.quantity);
    } else {
      const maxQty = getMaxCartQuantity(inc);
      if (maxQty > 0) {
        merged.push({
          ...inc,
          quantity: Math.min(maxQty, Math.max(1, inc.quantity)),
        });
      }
    }
  }
  return merged.filter((item) => item.quantity > 0);
}

interface CartState {
  items: CartItem[];
  cartName: string;
  deliveryLocation: DeliveryLocation | null;
  ownerEmail: string | null;
  setCartName: (name: string) => void;
  setDeliveryLocation: (location: DeliveryLocation | null) => void;
  syncForUser: (email: string | null) => void;
  syncStockFromCatalog: (products: Product[]) => void;
  addItem: (product: Product, quantity?: number) => void;
  increase: (id: number | string) => void;
  decrease: (id: number | string) => void;
  removeItem: (id: number | string) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: readCartFromStorage(null),
  cartName: readCartNameFromStorage(null),
  deliveryLocation: null,
  ownerEmail: null,
  setCartName: (name) => {
    const clean = name.trim() || DEFAULT_CART_NAME;
    writeCartNameToStorage(get().ownerEmail, clean);
    set({ cartName: clean });
  },
  setDeliveryLocation: (location) => set({ deliveryLocation: location }),
  syncForUser: (email) => {
    if (!email) {
      // Signing out starts a fresh guest cart and clears any previous guest cache.
      writeCartToStorage(null, []);
      writeCartNameToStorage(null, DEFAULT_CART_NAME);
      set({ items: [], cartName: DEFAULT_CART_NAME, ownerEmail: null });
      return;
    }
    const cleanEmail = email.toLowerCase();
    const userSaved = readCartFromStorage(cleanEmail);
    const savedName = readCartNameFromStorage(cleanEmail);
    const guestName = get().ownerEmail === null ? get().cartName : DEFAULT_CART_NAME;
    const nextName =
      savedName !== DEFAULT_CART_NAME
        ? savedName
        : guestName !== DEFAULT_CART_NAME
          ? guestName
          : DEFAULT_CART_NAME;
    // Preserve any items the user added while browsing as a guest before signing in.
    const guestItems = get().ownerEmail === null ? get().items : [];
    const merged = mergeCartItems(userSaved, guestItems);
    writeCartToStorage(cleanEmail, merged);
    writeCartNameToStorage(cleanEmail, nextName);
    writeCartToStorage(null, []);
    set({ items: merged, cartName: nextName, ownerEmail: cleanEmail });
  },
  syncStockFromCatalog: (products) =>
    set((state) => {
      if (state.items.length === 0 || products.length === 0) return state;
      const byId = new Map(products.map((p) => [String(p.id), p]));
      let changed = false;
      const nextItems: CartItem[] = [];

      for (const item of state.items) {
        const latest = byId.get(String(item.id));
        if (!latest) {
          nextItems.push(item);
          continue;
        }
        const maxQty = getMaxCartQuantity(latest);
        const clampedQty = Math.min(item.quantity, maxQty);
        if (item.stock !== latest.stock || clampedQty !== item.quantity) {
          changed = true;
        }
        if (clampedQty > 0) {
          nextItems.push({ ...item, stock: latest.stock, quantity: clampedQty });
        }
      }

      if (!changed) return state;
      writeCartToStorage(get().ownerEmail, nextItems);
      return { items: nextItems };
    }),
  addItem: (product, quantity = 1) =>
    set((state) => {
      const maxQty = getMaxCartQuantity(product);
      if (maxQty <= 0) return state;
      const qtyToAdd = Math.max(1, Math.floor(quantity));
      const existing = state.items.find((i) => i.id === product.id);
      if (existing && existing.quantity >= maxQty) {
        return state;
      }
      const nextItems = existing
        ? state.items.map((i) =>
            i.id === product.id
              ? {
                  ...i,
                  stock: product.stock,
                  quantity: Math.min(maxQty, i.quantity + qtyToAdd),
                }
              : i,
          )
        : [...state.items, { ...product, quantity: Math.min(maxQty, qtyToAdd) }];
      writeCartToStorage(get().ownerEmail, nextItems);
      return { items: nextItems };
    }),
  increase: (id) =>
    set((state) => {
      let changed = false;
      const nextItems = state.items.map((i) => {
        if (i.id !== id) return i;
        const maxQty = getMaxCartQuantity(i);
        if (i.quantity >= maxQty) return i;
        changed = true;
        return { ...i, quantity: i.quantity + 1 };
      });
      if (!changed) return state;
      writeCartToStorage(get().ownerEmail, nextItems);
      return { items: nextItems };
    }),
  decrease: (id) =>
    set((state) => {
      const nextItems = state.items
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0);
      writeCartToStorage(get().ownerEmail, nextItems);
      return { items: nextItems };
    }),
  removeItem: (id) =>
    set((state) => {
      const nextItems = state.items.filter((i) => i.id !== id);
      writeCartToStorage(get().ownerEmail, nextItems);
      return { items: nextItems };
    }),
  clear: () => {
    writeCartToStorage(get().ownerEmail, []);
    set({ items: [] });
  },
}));

export const selectCount = (s: CartState): number =>
  s.items.reduce((sum, i) => sum + i.quantity, 0);

export const selectTotal = (s: CartState): number =>
  s.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
