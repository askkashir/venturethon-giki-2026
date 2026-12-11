/** Per-transaction ceiling, in rupees. A crore is 10 million. */
export const MAX_AMOUNT = 10_000_000;

/** Added by the store when a real sale is saved. null means cost was unknown then. */
export interface SaleCostSnapshot {
  costBasis?: number | null;
}

/** Default profit is a markup on cost: Rs 400 with 20% markup suggests Rs 480. */
export function priceFromMarkup(cost: number, markupPercent: number): number {
  if (!Number.isFinite(cost) || cost < 0 || !Number.isFinite(markupPercent) || markupPercent < 0) {
    throw new Error("Enter a valid cost and profit percentage.");
  }
  const price = Math.round(cost * (1 + markupPercent / 100));
  if (!Number.isSafeInteger(price) || price > MAX_AMOUNT) throw new Error("Price cannot exceed 1 crore.");
  return price;
}

/** Both percentages are explicit: markup divides by cost; sales margin divides by revenue. */
export function saleMargin(unitCost: number | null | undefined, qty: number, total: number) {
  const known = unitCost != null && Number.isFinite(unitCost) && unitCost >= 0 &&
    Number.isFinite(qty) && qty > 0 && Number.isFinite(total) && total >= 0;
  const costTotal = known ? unitCost * qty : null;
  const profit = costTotal === null ? null : total - costTotal;
  return {
    costTotal,
    profit,
    markupPercent: profit !== null && costTotal !== null && costTotal > 0 ? profit / costTotal * 100 : null,
    marginPercent: profit !== null && total > 0 ? profit / total * 100 : null,
    belowCost: profit !== null && profit < 0,
  };
}
