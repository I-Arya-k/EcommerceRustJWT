import type { CartItem, Product, TaxSettings } from "../types";

export interface LineTaxBreakdown {
  subtotal: number;
  taxAmount: number;
  total: number;
  taxEnabled: boolean;
  taxRate: number;
  taxName: string;
  priceIncludesTax: boolean;
}

/**
 * Mirrors backend `services::tax::calculate_line_tax` in integer paisa/cents.
 */
export function resolveProductTax(
  product: Pick<
    Product,
    "price" | "taxEnabled" | "taxType" | "taxPercentage" | "priceIncludesTax"
  >,
  quantity: number,
  settings: TaxSettings | null | undefined,
): LineTaxBreakdown {
  const unitCents = Math.round(product.price * 100);
  const grossCents = unitCents * Math.max(1, Math.floor(quantity));
  const storeEnabled = settings?.taxEnabled ?? false;
  const effectiveEnabled = storeEnabled && product.taxEnabled !== false;
  const effectiveRate =
    product.taxPercentage !== undefined
      ? product.taxPercentage
      : (settings?.defaultTaxRate ?? 0);
  const effectiveInclusive =
    product.priceIncludesTax !== undefined
      ? product.priceIncludesTax
      : (settings?.priceIncludesTax ?? false);
  const taxName = product.taxType?.trim() || "VAT";

  if (!effectiveEnabled || !Number.isFinite(effectiveRate) || effectiveRate <= 0) {
    const amount = grossCents / 100;
    return {
      subtotal: amount,
      taxAmount: 0,
      total: amount,
      taxEnabled: false,
      taxRate: 0,
      taxName,
      priceIncludesTax: effectiveInclusive,
    };
  }

  if (effectiveInclusive) {
    const subtotalCents = Math.round((grossCents * 100) / (100 + effectiveRate));
    const taxCents = grossCents - subtotalCents;
    return {
      subtotal: subtotalCents / 100,
      taxAmount: taxCents / 100,
      total: grossCents / 100,
      taxEnabled: true,
      taxRate: effectiveRate,
      taxName,
      priceIncludesTax: true,
    };
  }

  const taxCents = Math.round((grossCents * effectiveRate) / 100);
  return {
    subtotal: grossCents / 100,
    taxAmount: taxCents / 100,
    total: (grossCents + taxCents) / 100,
    taxEnabled: true,
    taxRate: effectiveRate,
    taxName,
    priceIncludesTax: false,
  };
}

export function calculateGuestCartTotals(
  items: CartItem[],
  settings: TaxSettings | null | undefined,
): { subtotal: number; taxAmount: number; total: number } {
  let subtotalCents = 0;
  let taxCents = 0;
  let totalCents = 0;

  for (const item of items) {
    const res = resolveProductTax(item, item.quantity, settings);
    subtotalCents += Math.round(res.subtotal * 100);
    taxCents += Math.round(res.taxAmount * 100);
    totalCents += Math.round(res.total * 100);
  }

  return {
    subtotal: subtotalCents / 100,
    taxAmount: taxCents / 100,
    total: totalCents / 100,
  };
}
