import { create } from "zustand";
import type { CartItem, DeliveryLocation, OrderStatus, PurchaseOrder } from "../types";
import { computeOrderDates } from "../utils/orderFulfillment";
import { restoreStockPurchase } from "./stockStore";

const ORDERS_KEY_PREFIX = "urbanmarket_orders_v1:";
const ALL_ORDERS_KEY = "urbanmarket_all_orders_v1";

function storageKeyFor(email: string | null): string | null {
  return email ? `${ORDERS_KEY_PREFIX}${email.toLowerCase()}` : null;
}

function readOrders(email: string | null): PurchaseOrder[] {
  const key = storageKeyFor(email);
  if (!key) return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as PurchaseOrder[]) : [];
  } catch {
    return [];
  }
}

function writeOrders(email: string | null, orders: PurchaseOrder[]): void {
  const key = storageKeyFor(email);
  if (!key) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

export function readAllOrders(): PurchaseOrder[] {
  try {
    const byId = new Map<string, PurchaseOrder>();

    const allRaw = window.localStorage.getItem(ALL_ORDERS_KEY);
    if (allRaw) {
      const parsed = JSON.parse(allRaw) as unknown;
      if (Array.isArray(parsed)) {
        for (const item of parsed as PurchaseOrder[]) {
          if (item && item.id) byId.set(item.id, item);
        }
      }
    }

    // Also include any orders stored under per-user keys not yet in ALL_ORDERS_KEY.
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(ORDERS_KEY_PREFIX)) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) continue;
      for (const item of parsed as PurchaseOrder[]) {
        if (item && item.id && !byId.has(item.id)) {
          byId.set(item.id, item);
        }
      }
    }

    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  } catch {
    return [];
  }
}

function writeAllOrders(orders: PurchaseOrder[]): void {
  try {
    window.localStorage.setItem(ALL_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors.
  }
}

function updateStoredOrder(
  orderId: string,
  updater: (order: PurchaseOrder) => PurchaseOrder,
): { updated: PurchaseOrder | null; allOrders: PurchaseOrder[] } {
  const all = readAllOrders();
  let updatedOrder: PurchaseOrder | null = null;
  const nextAll = all.map((o) => {
    if (o.id !== orderId) return o;
    updatedOrder = updater(o);
    return updatedOrder;
  });

  if (!updatedOrder) {
    return { updated: null, allOrders: all };
  }

  writeAllOrders(nextAll);

  const userEmail = (updatedOrder as PurchaseOrder).userEmail;
  const userOrders = readOrders(userEmail);
  const hasUserEntry = userOrders.some((o) => o.id === orderId);
  const nextUserOrders = hasUserEntry
    ? userOrders.map((o) => (o.id === orderId ? (updatedOrder as PurchaseOrder) : o))
    : [updatedOrder as PurchaseOrder, ...userOrders];
  writeOrders(userEmail, nextUserOrders);

  return { updated: updatedOrder, allOrders: nextAll };
}

interface OrderState {
  orders: PurchaseOrder[];
  allOrders: PurchaseOrder[];
  ownerEmail: string | null;
  syncForUser: (email: string | null) => void;
  refreshAllOrders: () => void;
  recordOrder: (input: {
    id: string;
    cartName: string;
    items: CartItem[];
    subtotal: number;
    shipping: number;
    deliveryLocation?: DeliveryLocation;
    userEmail: string;
  }) => PurchaseOrder;
  acceptOrder: (orderId: string) => PurchaseOrder | null;
  rejectOrder: (orderId: string, reason?: string) => PurchaseOrder | null;
  advanceOrderStep: (orderId: string) => PurchaseOrder | null;
  updateOrderShipDate: (orderId: string, shipDateIso: string) => PurchaseOrder | null;
  clearOrders: () => void;
}

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  allOrders: readAllOrders(),
  ownerEmail: null,

  syncForUser: (email) => {
    const allOrders = readAllOrders();
    if (!email) {
      set({ orders: [], allOrders, ownerEmail: null });
      return;
    }
    const cleanEmail = email.toLowerCase();
    // Sync user's orders with latest statuses from global ledger
    const allById = new Map(allOrders.map((o) => [o.id, o]));
    const userOrders = readOrders(cleanEmail).map((o) => allById.get(o.id) ?? o);
    set({
      orders: userOrders,
      allOrders,
      ownerEmail: cleanEmail,
    });
  },

  refreshAllOrders: () => {
    const allOrders = readAllOrders();
    const ownerEmail = get().ownerEmail;
    const orders = ownerEmail
      ? allOrders.filter((o) => o.userEmail.toLowerCase() === ownerEmail)
      : get().orders;
    set({ allOrders, orders });
  },

  recordOrder: ({
    id,
    cartName,
    items,
    subtotal,
    shipping,
    deliveryLocation,
    userEmail,
  }) => {
    const cleanEmail = userEmail.toLowerCase();
    const createdAt = new Date().toISOString();
    const { shipDate } = computeOrderDates(createdAt, deliveryLocation?.distanceKm);
    const order: PurchaseOrder = {
      id,
      cartName,
      items: items.map((item) => ({ ...item })),
      subtotal,
      shipping,
      total: subtotal + shipping,
      createdAt,
      status: "pending",
      shipDate,
      updatedAt: createdAt,
      deliveryLocation,
      userEmail: cleanEmail,
    };

    const existing = get().ownerEmail === cleanEmail ? get().orders : readOrders(cleanEmail);
    const nextUser = [order, ...existing];
    writeOrders(cleanEmail, nextUser);

    const nextAll = [order, ...readAllOrders().filter((o) => o.id !== order.id)];
    writeAllOrders(nextAll);

    set({ orders: nextUser, allOrders: nextAll, ownerEmail: cleanEmail });
    return order;
  },

  acceptOrder: (orderId) => {
    const { updated, allOrders } = updateStoredOrder(orderId, (o) => ({
      ...o,
      status: "accepted",
      rejectionReason: undefined,
      updatedAt: new Date().toISOString(),
    }));
    if (!updated) return null;
    const ownerEmail = get().ownerEmail;
    set({
      allOrders,
      orders: ownerEmail ? readOrders(ownerEmail) : get().orders,
    });
    return updated;
  },

  rejectOrder: (orderId, reason) => {
    const existing = readAllOrders().find((o) => o.id === orderId);
    const wasAlreadyRejected = existing?.status === "rejected";

    const { updated, allOrders } = updateStoredOrder(orderId, (o) => ({
      ...o,
      status: "rejected",
      rejectionReason: reason?.trim() || "Order rejected by store admin",
      updatedAt: new Date().toISOString(),
    }));
    if (!updated) return null;

    if (!wasAlreadyRejected) {
      restoreStockPurchase(updated.items);
    }

    const ownerEmail = get().ownerEmail;
    set({
      allOrders,
      orders: ownerEmail ? readOrders(ownerEmail) : get().orders,
    });
    return updated;
  },

  advanceOrderStep: (orderId) => {
    const { updated, allOrders } = updateStoredOrder(orderId, (o) => {
      const current: OrderStatus = o.status ?? "pending";
      const now = new Date().toISOString();
      if (current === "pending") {
        return { ...o, status: "accepted", updatedAt: now };
      }
      if (current === "accepted") {
        return { ...o, status: "packaging", updatedAt: now };
      }
      if (current === "packaging") {
        return {
          ...o,
          status: "shipped",
          shippedAt: now,
          shipDate: o.shipDate ?? now,
          updatedAt: now,
        };
      }
      return o;
    });
    if (!updated) return null;
    const ownerEmail = get().ownerEmail;
    set({
      allOrders,
      orders: ownerEmail ? readOrders(ownerEmail) : get().orders,
    });
    return updated;
  },

  updateOrderShipDate: (orderId, shipDateIso) => {
    const { updated, allOrders } = updateStoredOrder(orderId, (o) => ({
      ...o,
      shipDate: shipDateIso,
      updatedAt: new Date().toISOString(),
    }));
    if (!updated) return null;
    const ownerEmail = get().ownerEmail;
    set({
      allOrders,
      orders: ownerEmail ? readOrders(ownerEmail) : get().orders,
    });
    return updated;
  },

  clearOrders: () => {
    const email = get().ownerEmail;
    writeOrders(email, []);
    set({ orders: [] });
  },
}));
