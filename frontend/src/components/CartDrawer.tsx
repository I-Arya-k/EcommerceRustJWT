import { useEffect, useRef, useState } from "react";
import { updateAdminProduct } from "../api/products";
import { formatPrice } from "../format";
import { useAuthStore } from "../store/authStore";
import { getMaxCartQuantity, selectTotal, useCartStore } from "../store/cartStore";
import { useOrderStore } from "../store/orderStore";
import { recordStockPurchase } from "../store/stockStore";
import type { Product, PurchaseOrder } from "../types";
import { calculateShippingFee } from "../utils/shippingDistance";
import { DeliveryLocationPicker } from "./DeliveryLocationPicker";
import { CartIcon, CheckIcon, CloseIcon, ShieldIcon } from "./Icons";
import { OrderFulfillmentTracker } from "./OrderFulfillmentTracker";
import { EmptyState } from "./States";

const iconBtn =
  "flex h-7 w-7 items-center justify-center rounded-full border border-[#c9d8e8] bg-white text-sm font-semibold text-[#12233a] transition hover:border-[#12233a] hover:bg-[#ffffff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a] disabled:cursor-not-allowed disabled:opacity-40";

interface CartDrawerProps {
  products?: Product[];
  onClose: () => void;
  onViewHistory?: () => void;
  onOrderCompleted?: () => void;
}

export function CartDrawer({
  products = [],
  onClose,
  onViewHistory,
  onOrderCompleted,
}: CartDrawerProps) {
  const currentUser = useAuthStore((s) => s.currentUser);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const {
    items,
    cartName,
    deliveryLocation,
    setCartName,
    setDeliveryLocation,
    syncStockFromCatalog,
    increase,
    decrease,
    removeItem,
    clear,
  } = useCartStore();
  const recordOrder = useOrderStore((s) => s.recordOrder);
  const total = useCartStore(selectTotal);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [placedOrder, setPlacedOrder] = useState<PurchaseOrder | null>(null);
  const [stockError, setStockError] = useState<string | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(cartName);

  useEffect(() => {
    setDraftName(cartName);
  }, [cartName]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const shippingCost =
    items.length === 0 || !deliveryLocation
      ? 0
      : calculateShippingFee(deliveryLocation.distanceKm);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    setCartName(draftName);
    setEditingName(false);
  };

  const handleBuyClick = async () => {
    if (!currentUser) {
      openAuthModal({
        mode: "signin",
        reason: "Sign in or create an account to complete your purchase.",
        pendingAction: { type: "checkout" },
      });
      return;
    }

    if (!deliveryLocation) {
      setStockError("Please point your delivery location on the map before buying.");
      return;
    }

    const catalogById = new Map(products.map((p) => [String(p.id), p]));
    const itemsWithLatestStock = items.map((item) => {
      const latest = catalogById.get(String(item.id));
      return {
        ...item,
        stock: latest?.stock ?? item.stock,
      };
    });

    const invalidItem = itemsWithLatestStock.find((item) => {
      const maxQty = getMaxCartQuantity(item);
      return maxQty <= 0 || item.quantity > maxQty;
    });

    if (invalidItem) {
      if (products.length > 0) {
        syncStockFromCatalog(products);
      }
      const maxQty = getMaxCartQuantity(invalidItem);
      setStockError(
        maxQty <= 0
          ? `"${invalidItem.name}" is now out of stock and was removed from your cart.`
          : `Only ${maxQty} unit(s) of "${invalidItem.name}" are available. Cart updated.`,
      );
      return;
    }

    setStockError(null);
    setPlacingOrder(true);

    try {
      recordStockPurchase(itemsWithLatestStock);

      if (currentUser.role === "admin") {
        await Promise.allSettled(
          itemsWithLatestStock
            .filter((item) => Number.isFinite(getMaxCartQuantity(item)))
            .map((item) =>
              updateAdminProduct(item.id, {
                stock: Math.max(0, getMaxCartQuantity(item) - item.quantity),
              }),
            ),
        );
      }

      const orderNumber = `UM-${Math.floor(100000 + Math.random() * 900000)}`;
      const createdOrder = recordOrder({
        id: orderNumber,
        cartName,
        items,
        subtotal: total,
        shipping: shippingCost,
        deliveryLocation,
        userEmail: currentUser.email,
      });
      setPlacedOrder(createdOrder);
      clear();
      onOrderCompleted?.();
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#12233a]/45 backdrop-blur-xs"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        id="cart-drawer"
        aria-label="Shopping cart"
        className="flex h-full w-full max-w-md flex-col border-l border-[#e3e9f0] bg-[#ffffff] shadow-2xl"
      >
        <div className="border-b border-[#e3e9f0] bg-white px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              {editingName ? (
                <form onSubmit={handleSaveName} className="flex items-center gap-2">
                  <label htmlFor="cart-name-input" className="sr-only">
                    Cart name
                  </label>
                  <input
                    id="cart-name-input"
                    type="text"
                    maxLength={28}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="Name your cart"
                    autoFocus
                    className="w-full rounded-lg border border-[#c9d8e8] bg-[#ffffff] px-2.5 py-1 text-sm font-semibold text-[#12233a] focus:border-[#12233a] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[#0072bc] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0072bc]"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-lg font-bold tracking-tight text-[#12233a]">
                    <span aria-hidden="true" className="mr-1.5">
                      <CartIcon className="h-6 w-6" />
                    </span>
                    {cartName}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(cartName);
                      setEditingName(true);
                    }}
                    className="shrink-0 rounded-full border border-[#d5dfea] px-2 py-0.5 text-[11px] font-semibold text-[#5b6b80] transition hover:border-[#12233a] hover:text-[#12233a]"
                  >
                    Rename
                  </button>
                </div>
              )}

              <p className="mt-0.5 text-xs text-[#5b6b80]">
                {currentUser ? (
                  <>
                    Signed in as <span className="font-semibold text-[#12233a]">{currentUser.name}</span>
                  </>
                ) : (
                  "Guest cart (sign in required to buy)"
                )}
              </p>
            </div>

            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#d5dfea] px-3 py-1.5 text-xs font-semibold text-[#12233a] transition hover:bg-[#f4f7fb] focus-visible:outline-2 focus-visible:outline-[#12233a]"
            >
              <CloseIcon className="h-3.5 w-3.5" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Distance Shipping Info */}
        <div className="border-b border-[#e3e9f0] bg-white px-5 py-3">
          <p className="text-xs font-medium text-[#33465f]">
            {items.length === 0
              ? "Add items and point your delivery location to calculate shipping."
              : deliveryLocation
                ? `Delivery to ${deliveryLocation.label} (${deliveryLocation.distanceKm} km from hub): ${formatPrice(shippingCost)}`
                : "Point your delivery location on the map below to calculate distance shipping."}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {placedOrder ? (
            <div className="rounded-2xl border border-[#D8E5DA] bg-white p-5 text-center shadow-xs">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#215C44] text-white">
                <CheckIcon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#12233a]">Order Confirmed</h3>
              <p className="mt-1 text-sm text-[#4f5f75]">
                Reference <span className="font-semibold text-[#12233a]">{placedOrder.id}</span> for{" "}
                <span className="font-semibold text-[#12233a]">{placedOrder.cartName}</span> has been registered for{" "}
                <span className="font-medium">{placedOrder.userEmail}</span>.
              </p>

              <OrderFulfillmentTracker order={placedOrder} variant="detailed" />

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {onViewHistory && (
                  <button
                    type="button"
                    onClick={() => {
                      setPlacedOrder(null);
                      onClose();
                      onViewHistory();
                    }}
                    className="rounded-full border border-[#0072bc] bg-white px-5 py-2.5 text-xs font-semibold text-[#0072bc] transition hover:bg-[#eef6fc]"
                  >
                    View Order History
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPlacedOrder(null);
                    onClose();
                  }}
                  className="rounded-full bg-[#0072bc] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0b4f99]"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="Your cart is empty"
              description="Add a product from the catalog to get started."
            />
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-[#e3e9f0] bg-white p-3"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    onError={(e) => {
                      if (item.fallbackImage && e.currentTarget.src !== item.fallbackImage) {
                        e.currentTarget.src = item.fallbackImage;
                      }
                    }}
                    className="h-16 w-20 shrink-0 rounded-xl bg-[#f4f7fb] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#12233a]">{item.name}</p>
                    <p className="text-xs text-[#66768c]">{item.colorway ?? item.category}</p>
                    <p className="mt-1 text-sm font-semibold text-[#12233a]">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        className={iconBtn}
                        onClick={() => decrease(item.id)}
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        −
                      </button>
                      <span
                        aria-label={`Quantity of ${item.name}`}
                        className="w-6 text-center text-xs font-bold text-[#12233a]"
                      >
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        className={iconBtn}
                        disabled={
                          item.quantity >=
                          getMaxCartQuantity({
                            stock:
                              products.find((p) => p.id === item.id)?.stock ?? item.stock,
                          })
                        }
                        onClick={() => increase(item.id)}
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name} from cart`}
                      className="text-[11px] font-semibold text-[#A13B28] hover:underline focus-visible:outline-2 focus-visible:outline-[#A13B28]"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {!placedOrder && items.length > 0 && (
            <div className="mt-4">
              <DeliveryLocationPicker
                value={deliveryLocation}
                onChange={(loc) => {
                  setDeliveryLocation(loc);
                  if (stockError?.includes("location")) {
                    setStockError(null);
                  }
                }}
              />
            </div>
          )}
        </div>

        <div className="border-t border-[#e3e9f0] bg-white px-5 py-4">
          <div className="space-y-1.5 text-sm">
            <p className="flex justify-between text-[#5b6b80]">
              <span>Distance Shipping</span>
              <span>
                {items.length === 0
                  ? "-"
                  : deliveryLocation
                    ? `${formatPrice(shippingCost)} (${deliveryLocation.distanceKm} km)`
                    : "Select location"}
              </span>
            </p>
            <p className="flex justify-between text-base font-bold text-[#12233a]" aria-live="polite">
              <span>Subtotal</span>
              <span data-testid="cart-total">{formatPrice(total)}</span>
            </p>
          </div>

          {items.length > 0 && (
            <div className="mt-4 space-y-2">
              {stockError && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#f5c2c0] bg-[#fff1f0] px-3 py-2 text-xs font-medium text-[#b42318]"
                >
                  {stockError}
                </p>
              )}
              {!currentUser && (
                <p className="flex items-center gap-2 rounded-xl border border-[#E9D7CE] bg-[#FDF6F2] px-3 py-2 text-xs font-medium text-[#8C3D21]">
                  <CartIcon className="h-4 w-4 shrink-0" />
                  <span>Sign in or create an account to buy these items.</span>
                </p>
              )}

              <button
                type="button"
                disabled={placingOrder}
                onClick={() => void handleBuyClick()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0072bc] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0072bc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12233a] disabled:opacity-60"
              >
                <CartIcon className="h-4 w-4 shrink-0" />
                <span>
                  {currentUser
                    ? `Buy now · ${formatPrice(total + shippingCost)}`
                    : `Sign in to buy · ${formatPrice(total + shippingCost)}`}
                </span>
              </button>

              <button
                type="button"
                onClick={clear}
                className="w-full rounded-full border border-[#c9d8e8] px-4 py-2 text-xs font-semibold text-[#33465f] transition hover:border-[#12233a] hover:text-[#12233a] focus-visible:outline-2 focus-visible:outline-[#12233a]"
              >
                Clear cart
              </button>
            </div>
          )}

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#66768c]">
            <ShieldIcon className="h-3.5 w-3.5 text-[#215C44]" />
            <span>30-day returns &amp; 2-year hardware warranty included</span>
          </p>
        </div>
      </aside>
    </div>
  );
}
