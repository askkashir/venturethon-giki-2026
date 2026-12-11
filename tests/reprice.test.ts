import "fake-indexeddb/auto";
import { afterEach, expect, it } from "vitest";
import { clearAll, getProduct, getDefaultMarkupPercent, saveProduct, setDefaultMarkupPercent } from "../src/lib/store";

afterEach(clearAll);

it("saving markup immediately reprices known costs and preserves stock and unknown costs", async () => {
  await saveProduct("black carpet", { price: 1000, cost: 650, stock: 25 });
  await saveProduct("unknown", { price: 700, stock: 2 });
  await setDefaultMarkupPercent(30);
  expect(await getProduct("black carpet")).toMatchObject({ price: 845, cost: 650, stock: 25 });
  expect(await getProduct("unknown")).toMatchObject({ price: 700, stock: 2 });
  expect(await getDefaultMarkupPercent()).toBe(30);
});

it("rolls back every price and the setting when any resulting price exceeds the limit", async () => {
  await saveProduct("a carpet", { price: 1000, cost: 650 });
  await saveProduct("z expensive", { price: 10_000_000, cost: 10_000_000 });
  await expect(setDefaultMarkupPercent(30)).rejects.toThrow();
  expect((await getProduct("a carpet"))?.price).toBe(1000);
  expect(await getDefaultMarkupPercent()).toBe(0);
});
