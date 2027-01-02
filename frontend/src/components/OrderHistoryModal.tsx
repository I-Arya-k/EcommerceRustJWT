import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { formatPrice } from "../format";
import { useAuthStore } from "../store/authStore";
import { getMaxCartQuantity, useCartStore } from "../store/cartStore";
import { useOrderStore } from "../store/orderStore";
import type { OrderStatus, Product, PurchaseOrder } from "../types";
import { getOrderFulfillmentSchedule, ORDER_STATUS_LABELS } from "../utils/orderFulfillment";
import { CartIcon, CloseIcon, PrinterIcon } from "./Icons";
import { OrderFulfillmentTracker } from "./OrderFulfillmentTracker";
import { OrderReceiptModal } from "./OrderReceiptModal";

interface OrderHistoryModalProps {
  open: boolean;
  products?: Product[];
  onClose: () => void;
  onNotify: (message: string) => void;
  onOpenCart: () => void;
}

type StatusFilter = "all" | OrderStatus;

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "bg-[#fff8e6] text-[#8c5a00]",
  confirmed: "bg-[#eef6fc] text-[#0072bc]",
  processing: "bg-[#e8f0fe] text-[#1d4ed8]",
  shipped: "bg-[#eaf7ef] text-[#215C44]",
  delivered: "bg-[#d1fae5] text-[#065f46]",
  cancelled: "bg-[#fff1f0] text-[#b42318]",
};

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

function formatShortOrderRef(ref: string): string {
  const clean = ref.trim();
  if (clean.length > 18 && clean.includes("-")) {
    return `#${clean.slice(0, 8)}`;
  }
  return clean;
}

export function OrderHistoryModal({
  open,
  products = [],
  onClose,
  onNotify,
  onOpenCart,
}: OrderHistoryModalProps) {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.currentUser);
  const {
    orders,
    ordersPagination,
    ordersLoading,
    ordersError,
    orderDetails,
    fetchMyOrders,
    fetchMyOrderDetail,
    cancelMyOrder,
  } = useOrderStore();
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const closeRef = useRef<HTMLButtonElement>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<PurchaseOrder | null>(null);

  const loadOrders = () =>
    fetchMyOrders({
      page,
      limit: 10,
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    });

  useEffect(() => {
    if (!open || !currentUser) return;
    void fetchMyOrders({
      page,
      limit: 10,
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    });
  }, [open, currentUser, page, statusFilter, fetchMyOrders]);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => closeRef.current?.focus());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !receiptOrder) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, receiptOrder]);

  if (!open || !currentUser) return null;

  const totalSpent = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.total, 0);
  const totalItemsPurchased = orders.reduce(
    (sum, o) => sum + o.items.reduce((s, item) => s + item.quantity, 0),
    0,
  );

  const catalogById = new Map(products.map((p) => [String(p.id), p]));

  const handleToggleDetails = async (orderId: string) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      return;
    }
    setExpandedOrderId(orderId);
    setBusyOrderId(orderId);
    try {
      await fetchMyOrderDetail(orderId);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not load full order details.");
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    setBusyOrderId(orderId);
    try {
      await cancelMyOrder(orderId);
      setConfirmCancelId(null);
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      onNotify(`Order ${orderId} cancelled and product stock restored.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Could not cancel order.");
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleOpenReceipt = async (order: PurchaseOrder) => {
    let target = orderDetails[order.id] ?? order;
    if (target.items.length === 0) {
      setBusyOrderId(order.id);
      try {
        target = await fetchMyOrderDetail(order.id);
      } catch {
        // Keep base order if detail fetch fails
      } finally {
        setBusyOrderId(null);
      }
    }
    setReceiptOrder({
      ...target,
      userName: target.userName || currentUser.name,
      userEmail: currentUser.email || target.userEmail,
    });
  };

  const handleReorderAll = (order: PurchaseOrder) => {
    let addedLines = 0;
    let skippedOrCapped = 0;
    for (const item of order.items) {
      const cat = catalogById.get(String(item.id));
      const latestStock = cat?.stock ?? item.stock;
      const maxQty = getMaxCartQuantity({ stock: latestStock });
      const inCartQty = cartItems.find((c) => String(c.id) === String(item.id))?.quantity ?? 0;
      const remaining = Number.isFinite(maxQty)
        ? Math.max(0, maxQty - inCartQty)
        : item.quantity;
      const qtyToAdd = Math.min(item.quantity, remaining);
      if (qtyToAdd > 0) {
        addItem({ ...item, image: cat?.image ?? item.image, stock: latestStock }, qtyToAdd);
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
        ? `Added ${addedLines} item(s) from ${order.orderNumber ?? order.id} (some items capped by available stock).`
        : `Added ${addedLines} item(s) from ${order.orderNumber ?? order.id} to your cart.`,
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
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#e3e9f0] bg-[#f8fafc] shadow-2xl"
      >
        {/* Clean Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#e3e9f0] bg-white px-6 py-4">
          <div>
            <h2 id="order-history-title" className="text-lg font-extrabold text-[#12233a]">
              Purchase History
            </h2>
            <p className="mt-0.5 text-xs text-[#5b6b80]">
              {currentUser.name} &middot; {ordersPagination.total}{" "}
              {ordersPagination.total === 1 ? "order" : "orders"} &middot; {totalItemsPurchased}{" "}
              {totalItemsPurchased === 1 ? "item" : "items"} &middot; Active spend:{" "}
              <span className="font-bold text-[#12233a]">{formatPrice(totalSpent)}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={ordersLoading}
              onClick={() => void loadOrders()}
              className="rounded-full border border-[#c9d8e8] bg-white px-3 py-1.5 text-xs font-semibold text-[#12233a] transition hover:border-[#0072bc] disabled:opacity-50"
            >
              {ordersLoading ? "Refreshing..." : "Refresh"}
            </button>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close purchase history"
              className="rounded-full p-1.5 text-[#5b6b80] hover:bg-[#f4f7fb] hover:text-[#12233a]"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        {/* Status filter pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#e3e9f0] bg-white px-6 py-2.5">
          {(
            [
              "all",
              "pending",
              "confirmed",
              "processing",
              "shipped",
              "delivered",
              "cancelled",
            ] as StatusFilter[]
          ).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setStatusFilter(key);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                statusFilter === key
                  ? "bg-[#123C70] text-white"
                  : "bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]"
              }`}
            >
              {key === "all" ? "All" : ORDER_STATUS_LABELS[key]}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {ordersError && (
            <div
              role="alert"
              className="rounded-xl border border-[#f5c2c0] bg-[#fff1f0] px-4 py-3 text-xs font-medium text-[#b42318]"
            >
              {ordersError}
            </div>
          )}

          {ordersLoading && orders.length === 0 ? (
            <div className="rounded-xl border border-[#e3e9f0] bg-white p-10 text-center text-sm text-[#5b6b80]">
              Loading your orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#c9d8e8] bg-white p-10 text-center">
              <p className="text-base font-bold text-[#12233a]">No orders found</p>
              <p className="mt-1 text-sm text-[#5b6b80]">
                Completed orders appear here with live status, receipts, and quick reorder.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 rounded-full bg-[#123C70] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0E315C]"
              >
                Browse Products
              </button>
            </div>
          ) : (
            orders.map((baseOrder) => {
              const order = orderDetails[baseOrder.id] ?? baseOrder;
              const status = order.status ?? "pending";
              const canCancel = status === "pending" || status === "confirmed";
              const isExpanded = expandedOrderId === order.id;
              const isBusy = busyOrderId === order.id;
              const schedule = getOrderFulfillmentSchedule(order);

              return (
                <article
                  key={order.id}
                  className="overflow-hidden rounded-xl border border-[#e3e9f0] bg-white"
                >
                  {/* Card Top: Order Ref, Date, Status, Total */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f5f9] px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        title={order.orderNumber ?? order.id}
                        className="font-mono text-xs font-bold text-[#12233a]"
                      >
                        {formatShortOrderRef(order.orderNumber ?? order.id)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGE[status]}`}
                      >
                        {ORDER_STATUS_LABELS[status]}
                      </span>
                      <span className="text-xs text-[#64748b]">
                        {formatOrderDate(order.createdAt)}
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-[#12233a]">
                      {formatPrice(order.total)}
                    </span>
                  </div>

                  {/* Items */}
                  {order.items.length > 0 && (
                    <ul className="divide-y divide-[#f1f5f9] px-5">
                      {order.items.map((item) => {
                        const cat = catalogById.get(String(item.id));
                        return (
                          <li
                            key={`${order.id}-${item.itemId ?? item.id}`}
                            className="flex items-center gap-3.5 py-3"
                          >
                            <img
                              src={cat?.image ?? item.image}
                              alt={item.name}
                              onError={(e) => {
                                if (item.fallbackImage && e.currentTarget.src !== item.fallbackImage) {
                                  e.currentTarget.src = item.fallbackImage;
                                }
                              }}
                              className="h-11 w-12 shrink-0 rounded-lg border border-[#e3e9f0] bg-[#f8fafc] object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[#12233a]">
                                {item.name}
                              </p>
                              <p className="text-xs text-[#64748b]">
                                Qty: {item.quantity} &times; {formatPrice(item.price)}
                              </p>
                            </div>
                            <span className="text-sm font-bold text-[#12233a]">
                              {formatPrice(item.price * item.quantity)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {/* Collapsible Details, Tracker, Breakdown & Status History */}
                  {isExpanded && (
                    <div className="space-y-3 border-t border-[#f1f5f9] bg-[#f8fafc] px-5 py-4 text-xs">
                      <OrderFulfillmentTracker order={order} variant="compact" />

                      <div className="grid gap-2 rounded-lg border border-[#e3e9f0] bg-white p-3 sm:grid-cols-2">
                        <div>
                          <p className="text-[11px] text-[#64748b]">Order Reference</p>
                          <p className="font-mono text-[11px] font-semibold text-[#12233a] break-all">
                            {order.orderNumber ?? order.id}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#64748b]">Breakdown</p>
                          <p className="text-[#12233a]">
                            Subtotal {formatPrice(order.subtotal)}
                            {order.taxAmount && order.taxAmount > 0
                              ? ` · Tax ${formatPrice(order.taxAmount)}`
                              : ""}
                            {order.shipping > 0
                              ? ` · Delivery ${formatPrice(order.shipping)}`
                              : ""}
                          </p>
                        </div>
                        {order.shippingAddress && (
                          <div className="sm:col-span-2">
                            <p className="text-[11px] text-[#64748b]">Delivery Details</p>
                            <p className="text-[#12233a]">
                              {order.shippingAddress}
                              {order.notes ? ` · ${order.notes}` : ""}
                            </p>
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="font-bold text-[#12233a]">Status History</p>
                        {isBusy && !order.statusHistory?.length ? (
                          <p className="mt-1 text-[#5b6b80]">Loading timeline...</p>
                        ) : order.statusHistory && order.statusHistory.length > 0 ? (
                          <ul className="mt-2 space-y-1.5">
                            {order.statusHistory.map((entry, idx) => (
                              <li
                                key={entry.id ?? `${order.id}-hist-${idx}`}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e3e9f0] bg-white px-3 py-1.5"
                              >
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[entry.status]}`}
                                  >
                                    {ORDER_STATUS_LABELS[entry.status]}
                                  </span>
                                  {entry.note && (
                                    <span className="text-[#33465f]">{entry.note}</span>
                                  )}
                                </div>
                                <span className="text-[11px] text-[#5b6b80]">
                                  {formatOrderDate(entry.createdAt)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1 text-[#5b6b80]">
                            Current status: {ORDER_STATUS_LABELS[status]} (
                            {formatOrderDate(order.createdAt)})
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Footer: Calm 1-line status + clean actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1f5f9] bg-[#fcfcfd] px-5 py-3">
                    <p className="text-xs text-[#64748b]">
                      <span>Stage: {schedule.currentStageLabel}</span>
                      <span className="mx-1.5">&middot;</span>
                      <span>
                        {status === "shipped" || status === "delivered"
                          ? `Shipped: ${schedule.shipDateFormatted}`
                          : status === "cancelled"
                            ? "Order cancelled"
                            : `Ships: ${schedule.shipDateFormatted}`}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleDetails(order.id)}
                        className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e293b] transition hover:border-[#123C70]"
                      >
                        {isExpanded ? "Hide History" : "Details & History"}
                      </button>

                      {canCancel &&
                        (confirmCancelId === order.id ? (
                          <div className="inline-flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-[#b42318]">
                              Are you sure?
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleCancelOrder(order.id)}
                              className="rounded-lg bg-[#b42318] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#931c12] disabled:opacity-50"
                            >
                              {isBusy ? "Cancelling..." : "Confirm Cancel"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmCancelId(null)}
                              className="rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#33465f]"
                            >
                              Keep
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmCancelId(order.id)}
                            className="rounded-lg border border-[#f5c2c0] bg-white px-3 py-1.5 text-xs font-semibold text-[#b42318] transition hover:bg-[#fff1f0] disabled:opacity-50"
                          >
                            Cancel Order
                          </button>
                        ))}

                      <button
                        type="button"
                        onClick={() => void handleOpenReceipt(order)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e293b] transition hover:border-[#123C70]"
                      >
                        <PrinterIcon className="h-3.5 w-3.5" />
                        <span>Receipt</span>
                      </button>

                      {order.items.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleReorderAll(order)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#123C70] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0E315C]"
                        >
                          <CartIcon className="h-3.5 w-3.5" />
                          <span>Buy all again</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {ordersPagination.total_pages > 1 && (
          <div className="flex items-center justify-between gap-2 border-t border-[#e3e9f0] bg-white px-6 py-3 text-xs text-[#5b6b80]">
            <span>
              Page {ordersPagination.page} of {ordersPagination.total_pages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || ordersLoading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#c9d8e8] px-3 py-1 font-semibold text-[#12233a] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= ordersPagination.total_pages || ordersLoading}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-[#c9d8e8] px-3 py-1 font-semibold text-[#12233a] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <OrderReceiptModal
        order={receiptOrder}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
}
