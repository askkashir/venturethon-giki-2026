import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { createPosSession } from "../src/lib/pos";
import { clearAll, getProduct, listEntries, setProductCost, setProductPrice, setProductStock } from "../src/lib/store";

beforeEach(clearAll);

it("flags a sale above known stock before allowing voice confirmation", async () => {
  await setProductPrice("suit", 500);
  await setProductStock("suit", 1);
  const session = createPosSession();
  expect(await session.handle("teen suit beche")).toMatchObject({
    kind: "entry", canConfirmByVoice: false,
    message: { en: expect.stringContaining("Insufficient stock") },
  });
  expect((await session.handle("haan")).kind).toBe("answer");
  expect(await listEntries()).toEqual([]);
  expect((await getProduct("suit"))?.stock).toBe(1);
});

it("never voice-confirms an amount above one crore", async () => {
  const session = createPosSession();
  const reply = await session.handle("bijli ka bill 10000001");
  expect(reply).toMatchObject({ kind: "entry", canConfirmByVoice: false });
  expect(reply.message.en).toContain("1 crore");
  await session.handle("haan");
  expect(await listEntries()).toEqual([]);
});

it("describes actual profit and both percentages using cost, without changing the sale", async () => {
  await setProductCost("suit", 400);
  await setProductStock("suit", 3);
  const session = createPosSession();
  const reply = await session.handle("ek suit becha 500 rupay");
  expect(reply).toMatchObject({ kind: "entry", canConfirmByVoice: true });
  expect(reply.message.en).toContain("profit Rs 100");
  expect(reply.message.en).toContain("25% on cost");
  expect(reply.message.en).toContain("20% of sales");
});

it("warns about a below-cost sale but lets the shopkeeper confirm it", async () => {
  await setProductCost("suit", 400);
  await setProductStock("suit", 3);
  const session = createPosSession();
  const reply = await session.handle("ek suit becha 350 rupay");
  expect(reply).toMatchObject({ kind: "entry", canConfirmByVoice: true });
  expect(reply.message.en).toContain("Below cost");
  expect(reply.message.en).toContain("loss Rs 50");
  expect((await session.handle("haan")).kind).toBe("saved");
  expect((await listEntries())[0].total).toBe(350);
});
