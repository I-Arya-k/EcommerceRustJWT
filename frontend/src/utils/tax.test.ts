import { describe, expect, it } from "vitest";
import { calculateGuestCartTotals, resolveProductTax } from "./tax";
import { PRODUCTS } from "../data/products";

describe("tax calculation helpers", () => {
  it("applies exclusive VAT from global settings when product uses store default", () => {
    const res = resolveProductTax(
      { price: 1000, taxEnabled: true },
      2,
      {
        taxEnabled: true,
        defaultTaxRateId: "rate-vat",
        defaultTaxRate: 13,
        priceIncludesTax: false,
      },
    );
    expect(res.subtotal).toBe(2000);
    expect(res.taxAmount).toBe(260);
    expect(res.total).toBe(2260);
    expect(res.taxName).toBe("VAT");
  });

  it("avoids double-charging inclusive tax and totals guest cart items accurately", () => {
    const summary = calculateGuestCartTotals(
      [
        { ...PRODUCTS[0], price: 1130, quantity: 1, taxEnabled: true, priceIncludesTax: true },
      ],
      {
        taxEnabled: true,
        defaultTaxRateId: "rate-vat",
        defaultTaxRate: 13,
        priceIncludesTax: false,
      },
    );
    expect(summary.subtotal).toBe(1000);
    expect(summary.taxAmount).toBe(130);
    expect(summary.total).toBe(1130);
  });
});
