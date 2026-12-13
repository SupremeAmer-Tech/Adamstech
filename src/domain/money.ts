// Money is always stored and calculated as whole minor units (kobo, cents), never as decimals.

export interface LineItem {
  description: string;
  qty: number;
  unit_price_minor: number;
}

export const CURRENCIES = ["NGN", "USD", "GBP", "EUR", "GHS", "ZAR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export function isCurrency(value: unknown): value is Currency {
  return typeof value === "string" && (CURRENCIES as readonly string[]).includes(value);
}

// Limits are a little tighter than the database so that totals always stay exact in JavaScript.
const MAX_ITEMS = 40;
const MAX_QTY = 9999;
const MAX_UNIT_PRICE_MINOR = 10_000_000_000;

export function lineTotal(item: LineItem): number {
  return item.qty * item.unit_price_minor;
}

export function sumItems(items: readonly LineItem[]): number {
  return items.reduce((sum, item) => sum + lineTotal(item), 0);
}

export type ItemsResult = { ok: true; items: LineItem[]; total: number } | { ok: false; error: string };

/** Checks a list of line items from a form and works out the total. */
export function validateItems(input: unknown): ItemsResult {
  if (!Array.isArray(input) || input.length === 0) {
    return { ok: false, error: "Add at least one item." };
  }
  if (input.length > MAX_ITEMS) {
    return { ok: false, error: `Use at most ${MAX_ITEMS} items.` };
  }

  const items: LineItem[] = [];
  for (const entry of input) {
    const raw = (typeof entry === "object" && entry !== null ? entry : {}) as Record<string, unknown>;
    const description = typeof raw.description === "string" ? raw.description.trim() : "";
    const qty = raw.qty;
    const price = raw.unit_price_minor;

    if (description.length === 0 || description.length > 200) {
      return { ok: false, error: "Each item needs a description of up to 200 characters." };
    }
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return { ok: false, error: `Quantity must be a whole number from 1 to ${MAX_QTY}.` };
    }
    if (typeof price !== "number" || !Number.isInteger(price) || price < 0 || price > MAX_UNIT_PRICE_MINOR) {
      return { ok: false, error: "Each price must be a valid amount." };
    }
    items.push({ description, qty, unit_price_minor: price });
  }

  const total = sumItems(items);
  if (total <= 0) {
    return { ok: false, error: "The total must be more than zero." };
  }
  return { ok: true, items, total };
}

/**
 * Turns what a person typed ("12,500.50") into minor units (1250050).
 * Returns null for anything that is not a plain amount with at most two decimals.
 */
export function toMinor(input: string | number): number | null {
  const cleaned = typeof input === "number" ? String(input) : input.replace(/[,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ""] = cleaned.split(".");
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(minor) ? minor : null;
}

export function formatMoney(minor: number, currency: string, locale = "en-NG"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(minor / 100);
}
