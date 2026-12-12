import type { SaleCostSnapshot } from "./costing";
import { canonicalParty } from "./parser";
import type { CreditBalance, DaySummary, Entry, ItemProfit, WeekReport } from "./types";

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

function emptySummary(): Omit<DaySummary, "date"> {
  return { moneyIn: 0, moneyOut: 0, left: 0, profit: null, creditGiven: 0, entryCount: 0 };
}

function addProfit(sum: number | null, amount: number | null): number | null {
  return amount === null ? sum : (sum ?? 0) + amount;
}

/** Cost of one, by lower-case product name: the shop's own cost price, used until a purchase is on record. */
export type CostMap = ReadonlyMap<string, number>;

export function costMap(products: { item: string; cost?: number | null }[]): CostMap {
  return new Map(products.flatMap((p) => (p.cost != null ? [[p.item.trim().toLowerCase(), p.cost] as const] : [])));
}

function saleProfits(entries: Entry[], costs?: CostMap): Map<Entry, number> {
  const purchases = new Map<string, number>(costs ?? []);
  const profits = new Map<Entry, number>();
  // At equal timestamps, a purchase has not occurred before a sale.
  const chronological = [...entries].sort((a, b) =>
    a.createdAt - b.createdAt || Number(a.type === "purchase") - Number(b.type === "purchase"));
  for (const entry of chronological) {
    if (!entry.item) continue;
    const key = entry.item.trim().toLowerCase();
    if (entry.type === "purchase" && entry.unitPrice !== null) {
      purchases.set(key, entry.unitPrice);
    } else if (entry.type === "sale" && entry.qty !== null) {
      const saved = entry as Entry & SaleCostSnapshot;
      const cost = Object.prototype.hasOwnProperty.call(saved, "costBasis") ? saved.costBasis : purchases.get(key);
      if (cost != null) profits.set(entry, entry.total - entry.qty * cost);
    }
  }
  return profits;
}

function accumulate(summary: Omit<DaySummary, "date">, entry: Entry, profit: number | null): void {
  if (entry.type === "sale" || entry.type === "credit_received") summary.moneyIn += entry.total;
  if (entry.type === "purchase" || entry.type === "expense") summary.moneyOut += entry.total;
  if (entry.type === "credit_given") summary.creditGiven += entry.total;
  summary.left = summary.moneyIn - summary.moneyOut;
  summary.profit = addProfit(summary.profit, profit);
  summary.entryCount++;
}

export function summarizeDay(entries: Entry[], date: Date = new Date(), costs?: CostMap): DaySummary {
  const key = dayKey(date);
  const profits = saleProfits(entries, costs);
  const summary = { date: key, ...emptySummary() };
  for (const entry of entries) {
    if (dayKey(new Date(entry.createdAt)) === key) accumulate(summary, entry, profits.get(entry) ?? null);
  }
  return summary;
}

export function weekReport(entries: Entry[], endDate: Date = new Date(), costs?: CostMap): WeekReport {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(endDate);
    date.setDate(date.getDate() - (6 - index));
    return { date: dayKey(date), ...emptySummary() };
  });
  const byDay = new Map(days.map((day) => [day.date, day]));
  const total = emptySummary();
  const items = new Map<string, ItemProfit>();
  const profits = saleProfits(entries, costs);
  const afterWeek = new Date(endDate);
  afterWeek.setHours(24, 0, 0, 0);

  for (const entry of entries) {
    const day = byDay.get(dayKey(new Date(entry.createdAt)));
    if (!day) continue;
    const profit = profits.get(entry) ?? null;
    accumulate(day, entry, profit);
    accumulate(total, entry, profit);
    if (entry.type === "sale" && entry.item) {
      const key = entry.item.trim().toLowerCase();
      const item = items.get(key) ?? { item: entry.item, qtySold: 0, revenue: 0, profit: null };
      item.qtySold += entry.qty ?? 0;
      item.revenue += entry.total;
      item.profit = addProfit(item.profit, profit);
      items.set(key, item);
    }
  }

  return {
    from: days[0].date,
    to: days[6].date,
    days,
    total,
    topItems: [...items.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    credit: creditBalances(entries.filter((entry) => entry.createdAt < afterWeek.getTime())),
  };
}

export function creditBalances(entries: Entry[]): CreditBalance[] {
  const map = new Map<string, CreditBalance>();
  for (const entry of entries) {
    if (!entry.party || (entry.type !== "credit_given" && entry.type !== "credit_received")) continue;
    const party = canonicalParty(entry.party);
    const balance = map.get(party) ?? { party, owed: 0, lastAt: entry.createdAt };
    balance.owed += entry.type === "credit_given" ? entry.total : -entry.total;
    balance.lastAt = Math.max(balance.lastAt, entry.createdAt);
    map.set(party, balance);
  }
  return [...map.values()].filter((balance) => balance.owed !== 0).sort((a, b) => b.owed - a.owed);
}

/** Summarizes a date range without discarding earlier purchase costs. */
export function summarizePeriod(entries: Entry[], from: number, to: number, costs?: CostMap) {
  const profits = saleProfits(entries, costs);
  const summary = emptySummary();
  let sales = 0;
  let expenses = 0;
  let purchases = 0;
  let salesWithoutCost = 0;
  for (const entry of entries) {
    if (entry.createdAt < from || entry.createdAt >= to) continue;
    const profit = profits.get(entry) ?? null;
    accumulate(summary, entry, profit);
    if (entry.type === "sale") {
      sales += entry.total;
      if (profit === null) salesWithoutCost++;
    }
    if (entry.type === "expense") expenses += entry.total;
    if (entry.type === "purchase") purchases += entry.total;
  }
  return { ...summary, sales, expenses, purchases, salesWithoutCost };
}
