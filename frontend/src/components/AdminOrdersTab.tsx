import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { formatPrice } from "../format";
import { useOrderStore } from "../store/orderStore";
import type { OrderStatus } from "../types";
import {
  formatDateInputValue,
  formatShortDate,
  getOrderFulfillmentSchedule,
} from "../utils/orderFulfillment";
import { OrderFulfillmentTracker } from "./OrderFulfillmentTracker";

interface AdminOrdersTabProps {
  onNotify: (message: string) => void;
}

type OrderFilter = "all" | OrderStatus;

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "bg-[#fff8e6] text-[#8c5a00]",
  accepted: "bg-[#eef6fc] text-[#0072bc]",
  packaging: "bg-[#e8f0fe] text-[#1d4ed8]",
  shipped: "bg-[#eaf7ef] text-[#215C44]",
  rejected: "bg-[#fff1f0] text-[#b42318]",
};

export function AdminOrdersTab({ onNotify }: AdminOrdersTabProps) {
  const queryClient = useQueryClient();
  const {
    allOrders,
    refreshAllOrders,
    acceptOrder,
    rejectOrder,
    advanceOrderStep,
    updateOrderShipDate,
  } = useOrderStore();

  const [filter, setFilter] = useState<OrderFilter>("all");
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    refreshAllOrders();
  }, [refreshAllOrders]);

  const counts: Record<OrderFilter, number> = {
    all: allOrders.length,
    pending: allOrders.filter((o) => (o.status ?? "pending") === "pending").length,
    accepted: allOrders.filter((o) => o.status === "accepted").length,
    packaging: allOrders.filter((o) => o.status === "packaging").length,
    shipped: allOrders.filter((o) => o.status === "shipped").length,
    rejected: allOrders.filter((o) => o.status === "rejected").length,
  };

  const visibleOrders =
    filter === "all"
      ? allOrders
      : allOrders.filter((o) => (o.status ?? "pending") === filter);

  const handleAccept = (orderId: string) => {
    const updated = acceptOrder(orderId);
    if (updated) {
      onNotify(`Order ${orderId} accepted and ready for packaging.`);
    }
  };

  const handleConfirmReject = (orderId: string) => {
    const updated = rejectOrder(orderId, rejectReason);
    if (updated) {
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      onNotify(`Order ${orderId} rejected and stock restored.`);
    }
    setRejectingOrderId(null);
    setRejectReason("");
  };

  const handleAdvance = (orderId: string) => {
    const updated = advanceOrderStep(orderId);
    if (!updated) return;
    const label = updated.status === "packaging" ? "Packaging" : "Shipped";
    onNotify(`Order ${orderId} moved to ${label}.`);
  };

  const handleShipDateChange = (orderId: string, dateVal: string) => {
    if (!dateVal) return;
    const parsed = new Date(`${dateVal}T10:00:00`);
    if (Number.isNaN(parsed.getTime())) return;
    const updated = updateOrderShipDate(orderId, parsed.toISOString());
    if (updated) {
      onNotify(
        `Updated ship date for ${orderId} to ${formatShortDate(parsed)}.`,
      );
    }
  };

  return (
    <section aria-label="Manage customer orders" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3e9f0] bg-white p-4">
        <div>
          <h2 className="text-base font-bold text-[#12233a]">
            Customer Orders &amp; Fulfillment
          </h2>
          <p className="text-xs text-[#5b6b80]">
            Accept or reject incoming orders, advance to packaging, and confirm shipping dates.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "All"],
              ["pending", "Pending Approval"],
              ["accepted", "Accepted"],
              ["packaging", "Packaging"],
              ["shipped", "Shipped"],
              ["rejected", "Rejected"],
            ] as Array<[OrderFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                filter === key
                  ? "border-[#0072bc] bg-[#0072bc] text-white"
                  : "border-[#c9d8e8] bg-white text-[#33465f] hover:border-[#0072bc]"
              }`}
            >
              {label} ({counts[key]})
            </button>
          ))}
        </div>
      </div>

      {visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#e3e9f0] bg-white px-6 py-12 text-center">
          <p className="text-sm font-bold text-[#12233a]">No orders found</p>
          <p className="mt-1 text-xs text-[#5b6b80]">
            Customer purchases will appear here for approval and shipping updates.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => {
            const status: OrderStatus = order.status ?? "pending";
            const schedule = getOrderFulfillmentSchedule(order);
            const isRejecting = rejectingOrderId === order.id;

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-2xl border border-[#e3e9f0] bg-white shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef3f9] bg-[#f9fbfd] px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full bg-[#0072bc]/10 px-3 py-0.5 text-xs font-bold text-[#0072bc]">
                      {order.id}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGE[status]}`}
                    >
                      {schedule.currentStageLabel}
                    </span>
                    <span className="text-xs font-semibold text-[#12233a]">
                      {order.userEmail}
                    </span>
                    <span className="text-xs text-[#5b6b80]">
                      {formatShortDate(order.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {status === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAccept(order.id)}
                          className="rounded-full bg-[#0072bc] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0b4f99]"
                        >
                          Accept Order
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingOrderId(isRejecting ? null : order.id);
                            setRejectReason("");
                          }}
                          className="rounded-full border border-[#f5c2c0] bg-white px-4 py-1.5 text-xs font-semibold text-[#b42318] transition hover:bg-[#fff1f0]"
                        >
                          Reject Order
                        </button>
                      </>
                    )}

                    {status === "accepted" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAdvance(order.id)}
                          className="rounded-full bg-[#0072bc] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0b4f99]"
                        >
                          Next Step: Start Packaging
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingOrderId(isRejecting ? null : order.id);
                            setRejectReason("");
                          }}
                          className="rounded-full border border-[#f5c2c0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#b42318] transition hover:bg-[#fff1f0]"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {status === "packaging" && (
                      <button
                        type="button"
                        onClick={() => handleAdvance(order.id)}
                        className="rounded-full bg-[#215C44] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#184734]"
                      >
                        Next Step: Mark as Shipped
                      </button>
                    )}
                  </div>
                </div>

                {isRejecting && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleConfirmReject(order.id);
                    }}
                    className="flex flex-wrap items-center gap-2 border-b border-[#f5c2c0] bg-[#fff5f5] px-4 py-3"
                  >
                    <label
                      htmlFor={`reject-reason-${order.id}`}
                      className="sr-only"
                    >
                      Rejection reason
                    </label>
                    <input
                      id={`reject-reason-${order.id}`}
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Optional rejection reason (e.g. Unreachable delivery zone)"
                      className="min-w-[240px] flex-1 rounded-xl border border-[#f5c2c0] bg-white px-3 py-1.5 text-xs text-[#12233a] focus:border-[#b42318] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-[#b42318] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#931c12]"
                    >
                      Confirm Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectingOrderId(null)}
                      className="rounded-full border border-[#c9d8e8] bg-white px-3 py-1.5 text-xs font-semibold text-[#33465f]"
                    >
                      Cancel
                    </button>
                  </form>
                )}

                <OrderFulfillmentTracker order={order} variant="compact" />

                <div className="divide-y divide-[#eef3f9] px-4">
                  {order.items.map((item) => (
                    <div
                      key={`${order.id}-${item.id}`}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-9 w-11 shrink-0 rounded-lg bg-[#f4f7fb] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#12233a]">
                            {item.name}
                          </p>
                          <p className="text-[#5b6b80]">
                            Qty: {item.quantity} &times; {formatPrice(item.price)}
                          </p>
                        </div>
                      </div>
                      <span className="font-bold text-[#12233a]">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef3f9] bg-[#f9fbfd] px-4 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-[#5b6b80]">
                    <span>
                      Subtotal: {formatPrice(order.subtotal)} &bull; Shipping:{" "}
                      {formatPrice(order.shipping)}
                      {order.deliveryLocation
                        ? ` (${order.deliveryLocation.label}, ${order.deliveryLocation.distanceKm} km)`
                        : ""}
                    </span>
                    {status !== "rejected" && status !== "shipped" && (
                      <label className="inline-flex items-center gap-1.5 font-semibold text-[#12233a]">
                        <span>Ship date:</span>
                        <input
                          type="date"
                          aria-label={`Ship date for ${order.id}`}
                          value={formatDateInputValue(schedule.shipDateIso)}
                          onChange={(e) =>
                            handleShipDateChange(order.id, e.target.value)
                          }
                          className="rounded-lg border border-[#c9d8e8] bg-white px-2 py-1 text-xs font-medium text-[#12233a] focus:border-[#0072bc] focus:outline-none"
                        />
                      </label>
                    )}
                  </div>
                  <span className="text-sm font-extrabold text-[#12233a]">
                    Total: {formatPrice(order.total)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
