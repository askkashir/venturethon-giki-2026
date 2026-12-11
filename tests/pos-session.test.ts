import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { createPosSession } from "../src/lib/pos";
import { addEntry, clearAll, getProduct, listEntries } from "../src/lib/store";

beforeEach(async () => {
  await clearAll();
});

describe("offline POS command session", () => {
  it("changes a price, sells from stock, and answers from the saved ledger", async () => {
    const pos = createPosSession();
    expect(await pos.handle("suit ki qeemat pandrah sau kar do")).toMatchObject({ kind: "confirmation" });
    expect(await getProduct("suit")).toBeUndefined();
    expect(await pos.handle("ہاں")).toMatchObject({ kind: "saved" });
    expect(await getProduct("سوٹ")).toMatchObject({ price: 1500 });

    expect(await pos.handle("das suit aur aaye")).toMatchObject({ kind: "confirmation" });
    expect(await pos.handle("haan")).toMatchObject({ kind: "saved" });
    expect(await pos.handle("teen suit beche")).toMatchObject({
      kind: "entry",
      canConfirmByVoice: true,
      entry: { fields: { type: "sale", item: "suit", qty: 3, total: 4500, unitPrice: 1500 } },
    });
    expect(await listEntries()).toHaveLength(0);
    expect(await pos.handle("haan")).toMatchObject({ kind: "saved" });

    expect(await pos.handle("suit ka stock kitna hai")).toMatchObject({
      kind: "answer", message: { en: "Stock for suit: 7." },
    });
    expect(await pos.handle("aaj kitni sale hui")).toMatchObject({ kind: "answer", message: { en: expect.stringContaining("4,500") } });
    expect(await pos.handle("aaj kitna munafa hua")).toMatchObject({ kind: "answer", message: { en: expect.stringContaining("costs are missing") } });
  });

  it("requires a new confirmation and prevents duplicate sends", async () => {
    const pos = createPosSession();
    await pos.handle("suit ki qeemat 2000 kar do");
    await pos.handle("nahi");
    expect(await pos.handle("haan")).toMatchObject({ kind: "answer" });
    expect(await getProduct("suit")).toBeUndefined();

    await pos.handle("das suit aur aaye");
    const replies = await Promise.all([pos.handle("haan"), pos.handle("haan")]);
    expect(replies.filter(({ kind }) => kind === "saved")).toHaveLength(1);
    expect(await getProduct("suit")).toMatchObject({ stock: 10 });
  });

  it("keeps demo entries and demo commands out of real stock and totals", async () => {
    const pos = createPosSession();
    expect(await pos.handle("das suit aur aaye", "sample")).toMatchObject({ kind: "answer" });
    await pos.handle("haan");
    expect(await getProduct("suit")).toBeUndefined();
    await pos.handle("teen suit beche, paintaalees sau ke", "sample");
    await pos.handle("haan");
    expect(await listEntries()).toMatchObject([{ total: 4500, source: "sample" }]);
    expect(await pos.handle("aaj kitni sale hui")).toMatchObject({ message: { en: expect.stringContaining("Rs 0") } });
  });

  it("uses historical purchase cost and computes the real sale margin", async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    await addEntry({
      type: "purchase", item: "suit", qty: 10, unitPrice: 1000, total: 10000,
      unit: null, party: null, source: "typed", heardText: "",
    }, { createdAt: yesterday.getTime() });
    const pos = createPosSession();
    await pos.handle("teen suit beche, paintaalees sau ke");
    await pos.handle("haan");
    expect(await pos.handle("aaj kitna munafa hua")).toMatchObject({ message: { en: expect.stringContaining("Rs 1,500") } });
  });
});
