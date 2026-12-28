import { beforeEach, describe, expect, it } from "vitest";
import { PRODUCTS } from "../data/products";
import { useOrderStore } from "./orderStore";
import { applyStockLedgerToProduct, recordStockPurchase } from "./stockStore";

const [firstProduct, secondProduct] = PRODUCTS;

describe("orderStore", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useOrderStore.setState({ orders: [], allOrders: [], ownerEmail: null });
  });

  it("records orders per user and restores them on syncForUser", () => {
    useOrderStore.getState().recordOrder({
      id: "UM-100001",
      cartName: "Desk Setup",
      items: [{ ...firstProduct, quantity: 2 }],
      subtotal: firstProduct.price * 2,
      shipping: 60,
      deliveryLocation: {
        label: "Kathmandu Center",
        lat: 27.71,
        lng: 85.317,
        distanceKm: 1.1,
      },
      userEmail: "user1@example.com",
    });

    expect(useOrderStore.getState().orders).toHaveLength(1);
    expect(useOrderStore.getState().orders[0].total).toBe(firstProduct.price * 2 + 60);
    expect(useOrderStore.getState().orders[0].status).toBe("pending");
    expect(useOrderStore.getState().orders[0].shipDate).toBeTruthy();

    // Switching to another user isolates their empty history
    useOrderStore.getState().syncForUser("user2@example.com");
    expect(useOrderStore.getState().orders).toHaveLength(0);

    // Switching back restores user1's order
    useOrderStore.getState().syncForUser("user1@example.com");
    expect(useOrderStore.getState().orders).toHaveLength(1);
    expect(useOrderStore.getState().orders[0].id).toBe("UM-100001");
  });

  it("prepends newer orders first and clears history for current user", () => {
    useOrderStore.getState().recordOrder({
      id: "UM-100001",
      cartName: "My Cart",
      items: [{ ...firstProduct, quantity: 1 }],
      subtotal: firstProduct.price,
      shipping: 250,
      userEmail: "user1@example.com",
    });
    useOrderStore.getState().recordOrder({
      id: "UM-100002",
      cartName: "My Cart",
      items: [{ ...secondProduct, quantity: 1 }],
      subtotal: secondProduct.price,
      shipping: 0,
      userEmail: "user1@example.com",
    });

    expect(useOrderStore.getState().orders.map((o) => o.id)).toEqual([
      "UM-100002",
      "UM-100001",
    ]);

    useOrderStore.getState().clearOrders();
    expect(useOrderStore.getState().orders).toHaveLength(0);
  });

  it("allows admin to accept, advance to packaging and shipped, or reject and restore stock", () => {
    const stocked = { ...firstProduct, id: 777, stock: 5 };
    recordStockPurchase([{ id: 777, quantity: 2, stock: 5 }]);
    expect(applyStockLedgerToProduct(stocked).stock).toBe(3);

    useOrderStore.getState().recordOrder({
      id: "UM-200001",
      cartName: "My Cart",
      items: [{ ...stocked, quantity: 2 }],
      subtotal: stocked.price * 2,
      shipping: 80,
      userEmail: "customer@example.com",
    });

    useOrderStore.getState().acceptOrder("UM-200001");
    expect(useOrderStore.getState().allOrders[0].status).toBe("accepted");

    useOrderStore.getState().advanceOrderStep("UM-200001");
    expect(useOrderStore.getState().allOrders[0].status).toBe("packaging");

    useOrderStore.getState().advanceOrderStep("UM-200001");
    expect(useOrderStore.getState().allOrders[0].status).toBe("shipped");

    // Rejecting a pending order restores its deducted stock
    useOrderStore.getState().recordOrder({
      id: "UM-200002",
      cartName: "My Cart",
      items: [{ ...stocked, quantity: 2 }],
      subtotal: stocked.price * 2,
      shipping: 80,
      userEmail: "customer@example.com",
    });
    useOrderStore.getState().rejectOrder("UM-200002", "Address unavailable");
    expect(useOrderStore.getState().allOrders[0].status).toBe("rejected");
    expect(applyStockLedgerToProduct(stocked).stock).toBe(5);
  });
});
