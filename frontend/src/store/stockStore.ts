export const STOCK_LEDGER_KEY = "urbanmarket_stock_ledger_v1";

export interface StockLedgerEntry {
  baseStock: number;
  deducted: number;
  updatedAt: string;
}

export type StockLedger = Record<string, StockLedgerEntry>;

function safeReadLedger(): StockLedger {
  try {
    const raw = localStorage.getItem(STOCK_LEDGER_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as StockLedger;
  } catch {
    return {};
  }
}

function safeWriteLedger(ledger: StockLedger): void {
  try {
    localStorage.setItem(STOCK_LEDGER_KEY, JSON.stringify(ledger));
  } catch {
    // Ignore storage quota errors
  }
}

export function readStockLedger(): StockLedger {
  return safeReadLedger();
}

export function applyStockLedgerToProduct<
  T extends { id: number | string; stock?: number },
>(product: T): T {
  if (typeof product.stock !== "number") {
    return product;
  }

  const key = String(product.id);
  const ledger = safeReadLedger();
  const entry = ledger[key];
  if (!entry) {
    return product;
  }

  if (product.stock !== entry.baseStock) {
    // Backend stock changed (for example, admin restocked or edited stock),
    // so clear the stale deduction and treat backend stock as authoritative.
    delete ledger[key];
    safeWriteLedger(ledger);
    return product;
  }

  const effectiveStock = Math.max(0, product.stock - entry.deducted);
  return { ...product, stock: effectiveStock };
}

export function recordStockPurchase(
  items: Array<{ id: number | string; quantity: number; stock?: number }>,
): void {
  const ledger = safeReadLedger();
  let changed = false;

  for (const item of items) {
    if (typeof item.stock !== "number") continue;
    const qty = Math.max(0, Math.floor(item.quantity));
    if (qty <= 0) continue;

    const key = String(item.id);
    const existing = ledger[key];
    const now = new Date().toISOString();

    if (existing) {
      ledger[key] = {
        baseStock: existing.baseStock,
        deducted: Math.min(existing.baseStock, existing.deducted + qty),
        updatedAt: now,
      };
    } else {
      ledger[key] = {
        baseStock: Math.max(0, item.stock),
        deducted: Math.min(Math.max(0, item.stock), qty),
        updatedAt: now,
      };
    }
    changed = true;
  }

  if (changed) {
    safeWriteLedger(ledger);
  }
}

export function clearStockDeduction(productId: number | string): void {
  const key = String(productId);
  const ledger = safeReadLedger();
  if (key in ledger) {
    delete ledger[key];
    safeWriteLedger(ledger);
  }
}

export function restoreStockPurchase(
  items: Array<{ id: number | string; quantity: number }>,
): void {
  const ledger = safeReadLedger();
  let changed = false;

  for (const item of items) {
    const key = String(item.id);
    const existing = ledger[key];
    if (!existing) continue;

    const qty = Math.max(0, Math.floor(item.quantity));
    if (qty <= 0) continue;

    const remainingDeducted = existing.deducted - qty;
    if (remainingDeducted <= 0) {
      delete ledger[key];
    } else {
      ledger[key] = {
        ...existing,
        deducted: remainingDeducted,
        updatedAt: new Date().toISOString(),
      };
    }
    changed = true;
  }

  if (changed) {
    safeWriteLedger(ledger);
  }
}
