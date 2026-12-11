import { describe, expect, it } from "vitest";
import { costMap, creditBalances, summarizeDay, weekReport } from "../src/lib/ledger";
import type { Entry } from "../src/lib/types";

const day = (date: number) => new Date(2026, 11, date, 12);
function entry(type: Entry["type"], total: number, date = 12, fields: Partial<Entry> = {}): Entry {
  return {
    id: crypto.randomUUID(), type, total, createdAt: day(date).getTime(),
    item: null, qty: null, unit: null, unitPrice: null, party: null,
    heardText: "", source: "typed", ...fields,
  };
}

describe("ledger", () => {
  it("separates cash movement and credit handed out", () => {
    const entries = [entry("sale", 4500), entry("purchase", 1700), entry("expense", 300),
      entry("credit_given", 900), entry("credit_received", 200)];
    expect(summarizeDay(entries, day(12))).toEqual({
      date: "2026-12-12", moneyIn: 4700, moneyOut: 2000, left: 2700,
      profit: null, creditGiven: 900, entryCount: 5,
    });
  });

  it("uses the latest earlier cost and leaves unknown profit null", () => {
    const sale = entry("sale", 1000, 12, { item: "suit", qty: 2 });
    const entries = [sale, entry("purchase", 400, 13, { item: "suit", unitPrice: 200 }),
      entry("purchase", 600, 11, { item: "suit", unitPrice: 300 }),
      entry("purchase", 500, 9, { item: "suit", unitPrice: 250 }),
      entry("purchase", 1000, 12, { item: "suit", unitPrice: 500 })];
    expect(summarizeDay(entries, day(12)).profit).toBe(400);
    expect(summarizeDay([sale], day(12)).profit).toBeNull();
  });

  it("reports seven local days, the top five items and prior credit", () => {
    const entries = [
      entry("purchase", 400, 1, { item: "suit", unitPrice: 200 }),
      entry("sale", 1000, 6, { item: "Suit", qty: 2 }),
      entry("sale", 400, 12, { item: "suit", qty: 1 }),
      entry("sale", 10000, 13, { item: "outside report" }),
      entry("credit_given", 100, 1, { party: "Ali" }),
      entry("credit_given", 50, 13, { party: "Other" }),
      ...["topi", "rice", "milk", "flour", "carpet"].map((item, i) => entry("sale", i + 1, 12, { item })),
    ];
    const report = weekReport(entries, day(12));
    expect(report.days).toHaveLength(7);
    expect(report).toMatchObject({
      from: "2026-12-06", to: "2026-12-12",
      total: { moneyIn: 1415, profit: 800, entryCount: 7 },
      credit: [{ party: "Ali", owed: 100 }],
    });
    expect(report.topItems.map(({ item }) => item)).toEqual(["Suit", "carpet", "flour", "milk", "rice"]);
    expect(report.topItems[0]).toEqual({ item: "Suit", qtySold: 3, revenue: 1400, profit: 800 });
  });

  it("subtracts repayments and sorts outstanding credit", () => {
    const balances = creditBalances([
      entry("credit_given", 500, 8, { party: "Ahmed" }),
      entry("credit_received", 200, 12, { party: "Ahmed" }),
      entry("credit_given", 400, 7, { party: "Ali" }),
      entry("credit_given", 100, 8, { party: "Sara" }),
      entry("credit_received", 100, 12, { party: "Sara" }),
    ]);
    expect(balances).toEqual([
      { party: "Ali", owed: 400, lastAt: day(7).getTime() },
      { party: "Ahmed", owed: 300, lastAt: day(12).getTime() },
    ]);
  });
});

describe("cost price fallback", () => {
  it("uses the product cost for profit when no purchase is on record", () => {
    const sale = { id: "1", type: "sale", item: "red mat", qty: 5, unit: null, unitPrice: 600, total: 3000, party: null, heardText: "", source: "voice", createdAt: Date.now() } as never;
    expect(summarizeDay([sale], new Date()).profit).toBeNull();
    expect(summarizeDay([sale], new Date(), costMap([{ item: "red mat", cost: 380 }])).profit).toBe(1100);
  });
});
