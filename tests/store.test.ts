import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addEntry, clearAll, deleteEntry, listEntries, subscribe, updateEntry } from "../src/lib/store";
import type { NewEntry } from "../src/lib/types";

const sample: NewEntry = {
  type: "sale", item: "suit", qty: 3, unit: null, unitPrice: 1500,
  total: 4500, party: null, heardText: "teen suit beche", source: "sample",
};

afterEach(async () => {
  vi.restoreAllMocks();
  await clearAll();
});

describe("IndexedDB ledger", () => {
  it("starts empty and notifies subscribers after committed changes", async () => {
    expect(await listEntries()).toEqual([]);
    const listener = vi.fn(() => listEntries());
    const unsubscribe = subscribe(listener);
    try {
      const added = await addEntry(sample);
      expect(await listener.mock.results[0].value).toEqual([added]);

      const updated = await updateEntry(added.id, { item: "topi" });
      expect(await listener.mock.results[1].value).toEqual([updated]);
      expect(updated).toMatchObject({ id: added.id, createdAt: added.createdAt, item: "topi" });

      await deleteEntry(added.id);
      expect(await listener.mock.results[2].value).toEqual([]);
      await clearAll();
      expect(await listener.mock.results[3].value).toEqual([]);
      unsubscribe();

      await addEntry(sample);
      expect(listener).toHaveBeenCalledTimes(4);
    } finally {
      unsubscribe();
    }
  });

  it("keeps past sample dates, clamps future dates and defaults to now", async () => {
    const now = 1_800_000_000_000;
    vi.spyOn(Date, "now").mockReturnValue(now);
    const past = await addEntry(sample, { createdAt: now - 1000 });
    const future = await addEntry(sample, { createdAt: now + 1000 });
    const defaulted = await addEntry(sample);

    expect(past.createdAt).toBe(now - 1000);
    expect(future.createdAt).toBe(now);
    expect(defaulted.createdAt).toBe(now);
    expect(await listEntries(now - 1000, now)).toEqual([past]);
    const rows = await listEntries();
    expect(rows.slice(0, 2)).toEqual(expect.arrayContaining([future, defaulted]));
    expect(rows[2]).toEqual(past);
  });

  it("composes concurrent updates and rejects updates to deleted entries", async () => {
    const added = await addEntry(sample);
    await Promise.all([updateEntry(added.id, { item: "cap" }), updateEntry(added.id, { total: 500 })]);
    expect(await listEntries()).toMatchObject([{ item: "cap", total: 500 }]);

    await deleteEntry(added.id);
    await expect(updateEntry(added.id, { total: 50 })).rejects.toThrow("not found");
  });
});
