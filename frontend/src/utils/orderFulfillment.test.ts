import { describe, expect, it } from "vitest";
import { computeOrderDates, getOrderFulfillmentSchedule } from "./orderFulfillment";

describe("orderFulfillment", () => {
  it("starts in Pending Approval with 4 stages (Order Placed, Pending Approval, Packaging, Shipped)", () => {
    const createdAt = "2026-12-25T10:00:00.000Z";
    const { shipDate } = computeOrderDates(createdAt, 4.5);

    expect(new Date(shipDate).toISOString()).toBe("2026-12-26T10:00:00.000Z");

    const schedule = getOrderFulfillmentSchedule({
      createdAt,
      status: "pending",
      shipDate,
      deliveryLocation: {
        label: "Lalitpur",
        lat: 27.6644,
        lng: 85.3188,
        distanceKm: 4.5,
      },
    });

    expect(schedule.currentStageLabel).toBe("Pending Approval");
    expect(schedule.stages.map((s) => `${s.label}:${s.status}`)).toEqual([
      "Order Placed:completed",
      "Pending Approval:current",
      "Packaging:upcoming",
      "Shipped:upcoming",
    ]);
  });

  it("transitions cleanly through Accepted, Packaging, Shipped, and Rejected", () => {
    const createdAt = "2026-12-25T10:00:00.000Z";
    const { shipDate } = computeOrderDates(createdAt, 145);

    expect(new Date(shipDate).toISOString()).toBe("2026-12-27T10:00:00.000Z");

    const accepted = getOrderFulfillmentSchedule({
      createdAt,
      status: "accepted",
      shipDate,
    });
    expect(accepted.currentStageLabel).toBe("Accepted");
    expect(accepted.stages.map((s) => `${s.label}:${s.status}`)).toEqual([
      "Order Placed:completed",
      "Accepted:completed",
      "Packaging:current",
      "Shipped:upcoming",
    ]);

    const shipped = getOrderFulfillmentSchedule({
      createdAt,
      status: "shipped",
      shipDate,
      shippedAt: "2026-12-27T12:00:00.000Z",
    });
    expect(shipped.currentStageLabel).toBe("Shipped");
    expect(shipped.stages.every((s) => s.status === "completed")).toBe(true);

    const rejected = getOrderFulfillmentSchedule({
      createdAt,
      status: "rejected",
      rejectionReason: "Out of delivery area",
      shipDate,
    });
    expect(rejected.currentStageLabel).toBe("Rejected");
    expect(rejected.stages[1].status).toBe("rejected");
    expect(rejected.stages[1].detail).toBe("Out of delivery area");
  });
});
