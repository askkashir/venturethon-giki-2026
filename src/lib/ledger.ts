// STUB (Claude): rough sums so the UI shows numbers. Codex replaces with the real rules:
// profit = for each sale, total minus (qty x latest purchase unitPrice of the same item
// before that sale); null when no cost is known. Pure functions, no storage access.
import type { CreditBalance, DaySummary, Entry, WeekReport } from "./types";

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function summarizeDay(entries: Entry[], date: Date = new Date()): DaySummary {
  const key = dayKey(date);
  const day = entries.filter((e) => dayKey(new Date(e.createdAt)) === key);
  const sum = (types: Entry["type"][]) =>
    day.filter((e) => types.includes(e.type)).reduce((s, e) => s + e.total, 0);
  const moneyIn = sum(["sale", "credit_received"]);
  const moneyOut = sum(["purchase", "expense"]);
  return {
    date: key,
    moneyIn,
    moneyOut,
    left: moneyIn - moneyOut,
    profit: null,
    creditGiven: sum(["credit_given"]),
    entryCount: day.length,
  };
}

export function weekReport(entries: Entry[], endDate: Date = new Date()): WeekReport {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(endDate);
    d.setDate(d.getDate() - (6 - i));
    return summarizeDay(entries, d);
  });
  const total = days.reduce(
    (t, d) => ({
      moneyIn: t.moneyIn + d.moneyIn,
      moneyOut: t.moneyOut + d.moneyOut,
      left: t.left + d.left,
      profit: null,
      creditGiven: t.creditGiven + d.creditGiven,
      entryCount: t.entryCount + d.entryCount,
    }),
    { moneyIn: 0, moneyOut: 0, left: 0, profit: null as number | null, creditGiven: 0, entryCount: 0 },
  );
  return { from: days[0].date, to: days[6].date, days, total, topItems: [], credit: creditBalances(entries) };
}

export function creditBalances(entries: Entry[]): CreditBalance[] {
  const map = new Map<string, CreditBalance>();
  for (const e of entries) {
    if (!e.party || (e.type !== "credit_given" && e.type !== "credit_received")) continue;
    const b = map.get(e.party) ?? { party: e.party, owed: 0, lastAt: 0 };
    b.owed += e.type === "credit_given" ? e.total : -e.total;
    b.lastAt = Math.max(b.lastAt, e.createdAt);
    map.set(e.party, b);
  }
  return [...map.values()].filter((b) => b.owed !== 0).sort((a, b) => b.owed - a.owed);
}
