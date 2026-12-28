import { useEffect, useRef } from "react";
import { formatPrice } from "../format";
import { useAuthStore } from "../store/authStore";
import { getMaxCartQuantity, useCartStore } from "../store/cartStore";
import { useOrderStore } from "../store/orderStore";
import type { Product, PurchaseOrder } from "../types";
import { CartIcon, CloseIcon } from "./Icons";
import { OrderFulfillmentTracker } from "./OrderFulfillmentTracker";

interface OrderHistoryModalProps {
  open: boolean;
  products?: Product[];
  onClose: () => void;
  onNotify: (message: string) => void;
  onOpenCart: () => void;
}

function formatOrderDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function OrderHistoryModal({
  open,
  products = [],
  onClose,
  onNotify,
  onOpenCart,
}: OrderHistoryModalProps) {
  const currentUser = useAuthStore((s) => s.currentUser);
  const { orders, refreshAllOrders, clearOrders } = useOrderStore();
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    refreshAllOrders();
    const id = requestAnimationFrame(() => closeRef.current?.focus());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open || !currentUser) return null;

  const totalSpent = orders.reduce((sum, o) => sum + o.total, 0);
  const totalItemsPurchased = orders.reduce(
    (sum, o) => sum + o.items.reduce((s, item) => s + item.quantity, 0),
    0,
  );

  const catalogById = new Map(products.map((p) => [String(p.id), p]));

  const handleReorderAll = (order: PurchaseOrder) => {
    let addedLines = 0;
    let skippedOrCapped = 0;
    for (const item of order.items) {
      const latestStock = catalogById.get(String(item.id))?.stock ?? item.stock;
      const maxQty = getMaxCartQuantity({ stock: latestStock });
      const inCartQty = cartItems.find((c) => c.id === item.id)?.quantity ?? 0;
      const remaining = Number.isFinite(maxQty)
        ? Math.max(0, maxQty - inCartQty)
        : item.quantity;
      const qtyToAdd = Math.min(item.quantity, remaining);
      if (qtyToAdd > 0) {
        addItem({ ...item, stock: latestStock }, qtyToAdd);
        addedLines += 1;
        if (qtyToAdd < item.quantity) skippedOrCapped += 1;
      } else {
        skippedOrCapped += 1;
      }
    }
    if (addedLines === 0) {
      onNotify("All items in this order are out of stock or already at max in your cart.");
      return;
    }
    onClose();
    onOpenCart();
    onNotify(
      skippedOrCapped > 0
        ? `Added ${addedLines} item(s) from ${order.id} (some items capped by available stock).`
        : `Added ${addedLines} item(s) from ${order.id} to your cart.`,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#12233a]/55 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-history-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#e3e9f0] bg-[#f4f7fb] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#e3e9f0] bg-white px-6 py-4">
          <div>
            <p className="text-xs font-bold text-[#0072bc]">
              {currentUser.name} ({currentUser.email})
            </p>
            <h2 id="order-history-title" className="mt-0.5 text-xl font-extrabold text-[#12233a]">
              Purchase History
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close purchase history"
            className="rounded-full p-2 text-[#5b6b80] hover:bg-[#f4f7fb] hover:text-[#12233a]"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-3 gap-3 border-b border-[#e3e9f0] bg-white px-6 py-3.5 text-center sm:text-left">
          <div>
            <p className="text-[11px] font-semibold text-[#5b6b80]">Orders Placed</p>
            <p className="text-lg font-extrabold text-[#12233a]">{orders.length}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#5b6b80]">Items Purchased</p>
            <p className="text-lg font-extrabold text-[#12233a]">{totalItemsPurchased}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#5b6b80]">Total Spent</p>
            <p className="text-lg font-extrabold text-[#0072bc]">{formatPrice(totalSpent)}</p>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#c9d8e8] bg-white p-10 text-center">
              <p className="text-base font-bold text-[#12233a]">No purchases yet</p>
              <p className="mt-1 text-sm text-[#5b6b80]">
                Items you buy from your cart will appear here with order references and quick reorder options.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 rounded-full bg-[#0072bc] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0b4f99]"
              >
                Browse Products
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <article
                key={order.id}
                className="overflow-hidden rounded-2xl border border-[#e3e9f0] bg-white shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef3f9] bg-[#f9fbfd] px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-[#0072bc]/10 px-3 py-0.5 text-xs font-bold text-[#0072bc]">
                      {order.id}
                    </span>
                    <span className="text-xs font-semibold text-[#12233a]">{order.cartName}</span>
                    <span className="text-xs text-[#5b6b80]">
                      {formatOrderDate(order.createdAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleReorderAll(order)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0072bc] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0b4f99]"
                  >
                    <CartIcon className="h-3.5 w-3.5" />
                    <span>Buy all again</span>
                  </button>
                </div>

                <OrderFulfillmentTracker order={order} variant="compact" />

                <ul className="divide-y divide-[#eef3f9] px-4">
                  {order.items.map((item) => {
                    const latestStock = catalogById.get(String(item.id))?.stock ?? item.stock;
                    const maxQty = getMaxCartQuantity({ stock: latestStock });
                    const inCartQty = cartItems.find((c) => c.id === item.id)?.quantity ?? 0;
                    const outOfStock = maxQty <= 0;
                    const atMax = !outOfStock && inCartQty >= maxQty;
                    return (
                      <li key={`${order.id}-${item.id}`} className="flex items-center gap-3 py-3">
                        <img
                          src={item.image}
                          alt={item.name}
                          onError={(e) => {
                            if (item.fallbackImage && e.currentTarget.src !== item.fallbackImage) {
                              e.currentTarget.src = item.fallbackImage;
                            }
                          }}
                          className="h-12 w-14 shrink-0 rounded-lg bg-[#f4f7fb] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#12233a]">{item.name}</p>
                          <p className="text-xs text-[#5b6b80]">
                            Qty: {item.quantity} &times; {formatPrice(item.price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-[#12233a]">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                          <button
                            type="button"
                            disabled={outOfStock || atMax}
                            onClick={() => {
                              addItem({ ...item, stock: latestStock }, 1);
                              onNotify(`Added ${item.name} to your cart.`);
                            }}
                            className="rounded-full border border-[#c9d8e8] px-3 py-1 text-[11px] font-semibold text-[#12233a] hover:border-[#0072bc] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {outOfStock ? "Out of stock" : atMax ? "Max in cart" : "Buy again"}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef3f9] bg-[#f9fbfd] px-4 py-2.5 text-xs">
                  <span className="text-[#5b6b80]">
                    Subtotal: {formatPrice(order.subtotal)} &bull; Shipping:{" "}
                    {order.shipping === 0 ? "Complimentary" : formatPrice(order.shipping)}
                    {order.deliveryLocation
                      ? ` (${order.deliveryLocation.label}, ${order.deliveryLocation.distanceKm} km)`
                      : ""}
                  </span>
                  <span className="text-sm font-extrabold text-[#12233a]">
                    Total: {formatPrice(order.total)}
                  </span>
                </div>
              </article>
            ))
          )}
        </div>

        {orders.length > 0 && (
          <div className="flex items-center justify-between border-t border-[#e3e9f0] bg-white px-6 py-3">
            <span className="text-xs text-[#5b6b80]">
              Saved for {currentUser.email}
            </span>
            <button
              type="button"
              onClick={() => {
                clearOrders();
                onNotify("Cleared purchase history.");
              }}
              className="rounded-full border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Clear History
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
