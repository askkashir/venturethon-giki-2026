import "fake-indexeddb/auto";
import { afterEach, expect, it, vi } from "vitest";
import { clearAll, getProduct, saveProduct, setProductPrice, subscribe } from "../src/lib/store";

afterEach(clearAll);

it("saves product edits and a priced delivery atomically", async () => {
  await saveProduct("red carpet", { price: 180, cost: 100, stock: 10 });
  const listener = vi.fn();
  const off = subscribe(listener);
  try {
    await saveProduct("red carpet", { price: 200, restock: { qty: 10, unitCost: 200 } });
    expect(await getProduct("red carpet")).toMatchObject({ price: 200, stock: 20, cost: 150 });
    expect(listener).toHaveBeenCalledTimes(1);
    await expect(saveProduct("red carpet", { price: 300, cost: 500, stock: 100, restock: { qty: -1, unitCost: 200 } })).rejects.toThrow();
    expect(await getProduct("red carpet")).toMatchObject({ price: 200, stock: 20, cost: 150 });
    expect(listener).toHaveBeenCalledTimes(1);
  } finally { off(); }
});

it("preserves another tab's updated price when only a stock delivery is saved", async () => {
  await saveProduct("red carpet", { price: 180, cost: 100, stock: 10 });
  await setProductPrice("red carpet", 220);
  await saveProduct("red carpet", { restock: { qty: 10, unitCost: 200 } });
  expect(await getProduct("red carpet")).toMatchObject({ price: 220, stock: 20, cost: 150 });
});

it("does not overwrite an existing product when adding a duplicate name", async () => {
  await saveProduct("red carpet", { createOnly: true, price: 180, cost: 100, stock: 10 });
  await expect(saveProduct("RED CARPET", { createOnly: true, price: 1, stock: 1 })).rejects.toThrow("already exists");
  expect(await getProduct("red carpet")).toMatchObject({ price: 180, cost: 100, stock: 10 });
});
