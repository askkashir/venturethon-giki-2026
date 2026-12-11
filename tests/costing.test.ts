import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addEntry, clearAll, deleteEntry, getProduct, listEntries, setProductCost, setProductStock, updateEntry, restockProduct, getDefaultMarkupPercent, setDefaultMarkupPercent, subscribe } from "../src/lib/store";
import { priceFromMarkup, saleMargin } from "../src/lib/costing";
import { costMap, summarizeDay } from "../src/lib/ledger";
import type { NewEntry } from "../src/lib/types";

const purchase = (qty: number, cost: number): NewEntry => ({ type: "purchase", item: "red carpet", qty, unit: null, unitPrice: cost, total: qty * cost, party: null, heardText: "", source: "typed" });
const sale = (qty: number, total: number): NewEntry => ({ ...purchase(qty, 100), type: "sale", total, unitPrice: total / qty });
afterEach(async () => { vi.restoreAllMocks(); await clearAll(); });

describe("weighted inventory cost", () => {
  it("averages quantities and costs, and keeps realized sale profit after later purchases", async () => {
    await addEntry(purchase(10, 100));
    await addEntry(purchase(10, 200));
    expect(await getProduct("red carpet")).toMatchObject({ stock: 20, cost: 150 });
    const sold = await addEntry(sale(2, 500));
    expect(summarizeDay([sold], new Date()).profit).toBe(200);
    await addEntry(purchase(2, 300));
    expect(await getProduct("red carpet")).toMatchObject({ stock: 20, cost: 165 });
    const current = (await getProduct("red carpet"))!;
    expect(summarizeDay(await listEntries(), new Date(), costMap([current])).profit).toBe(200);
  });

  it("weights only remaining stock, and allows loss-making sales", async () => {
    await addEntry(purchase(10, 100));
    await addEntry(sale(8, 1000));
    await addEntry(purchase(2, 200));
    expect(await getProduct("red carpet")).toMatchObject({ stock: 4, cost: 150 });
    const loss = await addEntry(sale(1, 100));
    expect(summarizeDay([loss], new Date()).profit).toBe(-50);
  });

  it("keeps historical unknown costs unknown when a cost is added later", async () => {
    await setProductStock("red carpet", 2);
    const sold = await addEntry(sale(1, 500));
    await setProductCost("red carpet", 400);
    expect(summarizeDay([sold], new Date(), costMap([{ item: "red carpet", cost: 400 }])).profit).toBeNull();
  });

  it("keeps sample purchases out of real cost", async () => {
    await restockProduct("red carpet", 10, 100);
    await addEntry({ ...purchase(10, 500), source: "sample" });
    expect(await getProduct("red carpet")).toMatchObject({ stock: 10, cost: 100 });
  });

  it("corrects purchase quantities/prices atomically and can undo a purchase", async () => {
    await restockProduct("red carpet", 10, 100);
    const bought = await addEntry(purchase(10, 200));
    await updateEntry(bought.id, { total: 3000, unitPrice: 300 });
    expect(await getProduct("red carpet")).toMatchObject({ stock: 20, cost: 200 });
    await deleteEntry(bought.id);
    expect(await getProduct("red carpet")).toMatchObject({ stock: 10, cost: 100 });
  });

  it("rolls back weighted cost and stock if the ledger write fails after inventory updates", async () => {
    await restockProduct("red carpet", 10, 100);
    vi.spyOn(crypto, "randomUUID").mockReturnValue("00000000-0000-0000-0000-000000000001");
    await addEntry(purchase(10, 200));
    const committed = await getProduct("red carpet");
    const listener = vi.fn();
    const off = subscribe(listener);
    try {
      await expect(addEntry(purchase(10, 300))).rejects.toThrow();
      expect(await getProduct("red carpet")).toEqual(committed);
      expect(await listEntries()).toHaveLength(1);
      expect(listener).not.toHaveBeenCalled();
    } finally { off(); }
  });

  it("publishes committed voice price, stock, and cost changes to live subscribers", async () => {
    const readings: Promise<unknown>[] = [];
    const off = subscribe(() => { readings.push(getProduct("red carpet")); });
    try {
      await restockProduct("red carpet", 10, 100);
      await addEntry(purchase(10, 200));
      await addEntry(sale(1, 500));
      expect(await readings[0]).toMatchObject({ stock: 10, cost: 100 });
      expect(await readings[1]).toMatchObject({ stock: 20, cost: 150 });
      expect(await readings[2]).toMatchObject({ stock: 19, cost: 150 });
    } finally { off(); }
  });

  it("does not reverse cost or stock after a newer physical count", async () => {
    await restockProduct("red carpet", 10, 100);
    const bought = await addEntry(purchase(10, 200));
    await setProductStock("red carpet", 12);
    await deleteEntry(bought.id);
    expect(await getProduct("red carpet")).toMatchObject({ stock: 12, cost: 150 });
  });

  it("rejects over-stock and over-crore writes without changing stock or costs", async () => {
    await restockProduct("red carpet", 2, 100);
    await expect(addEntry(sale(3, 100))).rejects.toThrow("Insufficient stock");
    await expect(addEntry(purchase(1, 10_000_001))).rejects.toThrow();
    expect(await getProduct("red carpet")).toMatchObject({ stock: 2, cost: 100 });
    expect(await listEntries()).toEqual([]);
  });
});

describe("pricing and realized percentages", () => {
  it("distinguishes markup on cost from margin on sales and warns without blocking losses", () => {
    expect(priceFromMarkup(400, 20)).toBe(480);
    expect(saleMargin(400, 1, 500)).toMatchObject({ costTotal: 400, profit: 100, markupPercent: 25, marginPercent: 20, belowCost: false });
    expect(saleMargin(400, 1, 350)).toMatchObject({ profit: -50, markupPercent: -12.5, belowCost: true });
    expect(saleMargin(null, 1, 350).profit).toBeNull();
    expect(saleMargin(0, 1, 350).markupPercent).toBeNull();
  });

  it("persists the default markup and clears it with shop data", async () => {
    expect(await getDefaultMarkupPercent()).toBe(0);
    await setDefaultMarkupPercent(20);
    expect(await getDefaultMarkupPercent()).toBe(20);
    await expect(setDefaultMarkupPercent(-1)).rejects.toThrow();
    await clearAll();
    expect(await getDefaultMarkupPercent()).toBe(0);
  });
});
