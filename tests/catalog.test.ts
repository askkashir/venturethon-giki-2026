import "fake-indexeddb/auto";
import { openDB } from "idb";
import { afterEach, describe, expect, it } from "vitest";
import {
  addEntry, adjustStock, clearAll, deleteEntry, getProduct, listEntries, listProducts,
  setProductPrice, setProductStock, updateEntry,
} from "../src/lib/store";
import type { NewEntry } from "../src/lib/types";

const sale: NewEntry = {
  type: "sale", item: "suit", qty: 3, unit: null, unitPrice: 1500,
  total: 4500, party: null, heardText: "", source: "voice",
};

afterEach(clearAll);

describe("POS stock and catalog", () => {
  it("upgrades the existing ledger without claiming a starting stock balance", async () => {
    const legacy = await openDB("bolta-khata", 1, {
      upgrade(db) {
        db.createObjectStore("entries", { keyPath: "id" }).createIndex("createdAt", "createdAt");
      },
    });
    const prior = { ...sale, id: "legacy-sale", createdAt: Date.now() };
    await legacy.add("entries", prior);
    legacy.close();
    expect(await listEntries()).toEqual([prior]);
    expect(await listProducts()).toEqual([]);
  });

  it("keeps the selling price separate from stock and prior entry prices", async () => {
    const entry = await addEntry(sale);
    await setProductPrice(" SUITS ", 1600);
    expect(await getProduct("سوٹ")).toMatchObject({ item: "suit", price: 1600, stockKnown: false });
    expect(await listEntries()).toEqual([entry]);
    await adjustStock("suit", 10);
    await updateEntry(entry.id, { total: 4600 });
    expect(await getProduct("suit")).toMatchObject({ price: 1600, stock: 10, stockKnown: true });
    await deleteEntry(entry.id);
    expect((await getProduct("suit"))?.stock).toBe(10);
  });

  it("receives purchases and adjusts stock on sales, edits and deletes", async () => {
    await addEntry({ ...sale, type: "purchase", qty: 10, unitPrice: 900, total: 9000 });
    const entry = await addEntry(sale);
    expect((await getProduct("suit"))?.stock).toBe(7);
    await updateEntry(entry.id, { qty: 5 });
    expect((await getProduct("suit"))?.stock).toBe(5);
    await deleteEntry(entry.id);
    expect((await getProduct("suit"))?.stock).toBe(10);
  });

  it("rolls back entry and stock together when inventory is insufficient", async () => {
    await adjustStock("suit", 5);
    await adjustStock("topi", 1);
    const entry = await addEntry(sale);
    await expect(addEntry(sale)).rejects.toThrow("Insufficient stock");
    await expect(updateEntry(entry.id, { item: "topi" })).rejects.toThrow("Insufficient stock");
    expect(await listEntries()).toEqual([entry]);
    expect((await getProduct("suit"))?.stock).toBe(2);
    expect((await getProduct("topi"))?.stock).toBe(1);
  });

  it("keeps demo rows out of the catalog and clears all local data", async () => {
    await adjustStock("suit", 1);
    const sample = await addEntry({ ...sale, source: "sample" });
    await addEntry({ ...sale, type: "purchase", source: "sample" });
    await updateEntry(sample.id, { qty: 2, source: "typed" });
    expect(await listProducts()).toMatchObject([{ item: "suit", stock: 1 }]);
    await clearAll();
    expect(await listProducts()).toEqual([]);
    expect(await listEntries()).toEqual([]);
  });

  it("sets a counted stock level without changing the price", async () => {
    await setProductPrice("suit", 1600);
    await adjustStock("suit", 1);
    expect(await setProductStock("سوٹ", 0)).toMatchObject({ price: 1600, stock: 0, stockKnown: true });
    await expect(addEntry(sale)).rejects.toThrow("Insufficient stock");
    await expect(setProductStock("suit", -1)).rejects.toThrow("valid stock count");
    expect((await getProduct("suit"))?.stock).toBe(0);
  });

  it("keeps a physical count when older ledger movements are edited or deleted", async () => {
    await adjustStock("suit", 10);
    const older = await addEntry(sale);
    await setProductStock("suit", 12);
    await setProductStock("topi", 4);
    await updateEntry(older.id, { qty: 5 });
    await updateEntry(older.id, { item: "topi" });
    await deleteEntry(older.id);
    expect((await getProduct("suit"))?.stock).toBe(12);
    expect((await getProduct("topi"))?.stock).toBe(4);

    const newer = await addEntry(sale);
    expect((await getProduct("suit"))?.stock).toBe(9);
    await deleteEntry(newer.id);
    expect((await getProduct("suit"))?.stock).toBe(12);
  });
});
