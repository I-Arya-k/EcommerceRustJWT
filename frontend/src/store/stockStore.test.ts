import { beforeEach, describe, expect, it } from "vitest";
import {
  STOCK_LEDGER_KEY,
  applyStockLedgerToProduct,
  clearStockDeduction,
  recordStockPurchase,
} from "./stockStore";

describe("stockStore", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("deducts purchased units from backend stock until zero", () => {
    const product = { id: 3, name: "Bluetooth Tower Speaker", stock: 14 };
    recordStockPurchase([{ id: 3, quantity: 4, stock: 14 }]);
    expect(applyStockLedgerToProduct(product).stock).toBe(10);

    recordStockPurchase([{ id: 3, quantity: 10, stock: 10 }]);
    expect(applyStockLedgerToProduct(product).stock).toBe(0);
    expect(window.localStorage.getItem(STOCK_LEDGER_KEY)).toBeTruthy();
  });

  it("resets deduction if backend stock changes (admin restock)", () => {
    const product = { id: 3, name: "Bluetooth Tower Speaker", stock: 14 };
    recordStockPurchase([{ id: 3, quantity: 14, stock: 14 }]);
    expect(applyStockLedgerToProduct(product).stock).toBe(0);

    const restocked = { id: 3, name: "Bluetooth Tower Speaker", stock: 20 };
    expect(applyStockLedgerToProduct(restocked).stock).toBe(20);
  });

  it("clears deduction explicitly when admin sets stock back to the same number", () => {
    const product = { id: 3, name: "Bluetooth Tower Speaker", stock: 14 };
    recordStockPurchase([{ id: 3, quantity: 14, stock: 14 }]);
    expect(applyStockLedgerToProduct(product).stock).toBe(0);

    clearStockDeduction(3);
    expect(applyStockLedgerToProduct(product).stock).toBe(14);
  });
});
