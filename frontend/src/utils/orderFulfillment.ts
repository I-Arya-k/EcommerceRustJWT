import type { OrderStatus, PurchaseOrder } from "../types";

export type FulfillmentStageKey =
  | "placed"
  | "accepted"
  | "packaging"
  | "shipped";

export type FulfillmentStageStatus =
  | "completed"
  | "current"
  | "upcoming"
  | "rejected";

export interface FulfillmentStage {
  key: FulfillmentStageKey;
  label: string;
  detail: string;
  dateText: string;
  status: FulfillmentStageStatus;
}

export interface OrderFulfillmentSchedule {
  status: OrderStatus;
  shipDateIso: string;
  shipDateFormatted: string;
  currentStageLabel: string;
  stages: FulfillmentStage[];
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function formatShortDate(isoOrDate: string | Date): string {
  try {
    const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
    return new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  } catch {
    return String(isoOrDate);
  }
}

export function formatDateInputValue(isoOrDate: string | Date): string {
  try {
    const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  } catch {
    return "";
  }
}

export function computeOrderDates(createdAtIso: string, distanceKm?: number) {
  const created = new Date(createdAtIso);
  const shipOffsetDays = typeof distanceKm === "number" && distanceKm > 25 ? 2 : 1;
  const shipDate = addDays(created, shipOffsetDays);

  return {
    shipDate: shipDate.toISOString(),
  };
}

export function getOrderFulfillmentSchedule(
  order: Pick<
    PurchaseOrder,
    "createdAt" | "status" | "rejectionReason" | "shipDate" | "shippedAt" | "deliveryLocation"
  >,
): OrderFulfillmentSchedule {
  const status: OrderStatus = order.status ?? "pending";
  const created = new Date(order.createdAt);
  const fallback = computeOrderDates(
    order.createdAt,
    order.deliveryLocation?.distanceKm,
  );
  const shipDateIso = order.shippedAt ?? order.shipDate ?? fallback.shipDate;
  const shipDateFormatted = formatShortDate(shipDateIso);
  const placedDateFormatted = formatShortDate(created);

  if (status === "rejected") {
    return {
      status,
      shipDateIso,
      shipDateFormatted,
      currentStageLabel: "Rejected",
      stages: [
        {
          key: "placed",
          label: "Order Placed",
          detail: "Submitted by customer",
          dateText: placedDateFormatted,
          status: "completed",
        },
        {
          key: "accepted",
          label: "Rejected",
          detail: order.rejectionReason?.trim() || "Order declined by store admin",
          dateText: placedDateFormatted,
          status: "rejected",
        },
        {
          key: "packaging",
          label: "Packaging",
          detail: "Cancelled",
          dateText: "N/A",
          status: "upcoming",
        },
        {
          key: "shipped",
          label: "Shipped",
          detail: "Cancelled",
          dateText: "N/A",
          status: "upcoming",
        },
      ],
    };
  }

  const isAccepted =
    status === "accepted" || status === "packaging" || status === "shipped";
  const isPackagingDone = status === "shipped";
  const isShipped = status === "shipped";

  const stages: FulfillmentStage[] = [
    {
      key: "placed",
      label: "Order Placed",
      detail: "Order registered and stock reserved",
      dateText: placedDateFormatted,
      status: "completed",
    },
    {
      key: "accepted",
      label: isAccepted ? "Accepted" : "Pending Approval",
      detail: isAccepted
        ? "Approved by UrbanMarket admin"
        : "Waiting for admin to accept or reject",
      dateText: isAccepted ? placedDateFormatted : "Awaiting review",
      status: isAccepted ? "completed" : "current",
    },
    {
      key: "packaging",
      label: "Packaging",
      detail: isPackagingDone
        ? "Packed and quality checked"
        : status === "packaging"
          ? "Items are being packed now"
          : isAccepted
            ? "Queued as next step for packaging"
            : "Starts after admin acceptance",
      dateText: status === "packaging" || isPackagingDone ? placedDateFormatted : "Upcoming",
      status: isPackagingDone
        ? "completed"
        : status === "accepted" || status === "packaging"
          ? "current"
          : "upcoming",
    },
    {
      key: "shipped",
      label: "Shipped",
      detail: isShipped
        ? `Dispatched on ${shipDateFormatted}`
        : `Scheduled ship date: ${shipDateFormatted}`,
      dateText: shipDateFormatted,
      status: isShipped ? "completed" : "upcoming",
    },
  ];

  const currentLabelMap: Record<OrderStatus, string> = {
    pending: "Pending Approval",
    accepted: "Accepted",
    packaging: "Packaging",
    shipped: "Shipped",
    rejected: "Rejected",
  };

  return {
    status,
    shipDateIso,
    shipDateFormatted,
    currentStageLabel: currentLabelMap[status],
    stages,
  };
}
