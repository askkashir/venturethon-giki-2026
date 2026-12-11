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

describe("commands store English product names", () => {
  async function seed() {
    const { setProductPrice, setProductStock, listProducts } = await import("../src/lib/store");
    await setProductPrice("black carpet", 1000);
    await setProductStock("black carpet", 25);
    await setProductPrice("red mat", 600);
    await setProductStock("red mat", 20);
    return listProducts;
  }

  it("changes the price of the real product, not a new Urdu one", async () => {
    const listProducts = await seed();
    const pos = createPosSession();
    expect(await pos.handle("بلیک کارپٹ کی قیمت بارہ سو کر دو")).toMatchObject({
      kind: "confirmation", message: { en: expect.stringContaining("black carpet") },
    });
    expect(await pos.handle("haan")).toMatchObject({ kind: "saved" });
    expect(await getProduct("black carpet")).toMatchObject({ price: 1200 });
    expect((await listProducts()).map((p) => p.item).sort()).toEqual(["black carpet", "red mat"]);
  });

  it("sets stock by an Urdu-spelled name and answers how many are left", async () => {
    await seed();
    const pos = createPosSession();
    await pos.handle("ریڈ میٹ کا اسٹاک تیس کر دو");
    await pos.handle("haan");
    expect(await getProduct("red mat")).toMatchObject({ stock: 30 });
    expect(await pos.handle("بلیک کارپٹ کتنے باقی ہیں")).toMatchObject({
      kind: "answer", message: { en: "Stock for black carpet: 25." },
    });
  });

  it("understands kala carpet as black carpet and saves a voice sale in English", async () => {
    await seed();
    const pos = createPosSession();
    expect(await pos.handle("kala carpet ki qeemat 1100 kar do")).toMatchObject({
      kind: "confirmation", message: { en: expect.stringContaining("black carpet") },
    });
    await pos.handle("haan");
    expect(await pos.handle("پانچ ریڈ میٹ بیچے آٹھ سو")).toMatchObject({ canConfirmByVoice: true });
    expect(await pos.handle("haan")).toMatchObject({ kind: "saved" });
    expect((await listEntries())[0]).toMatchObject({ item: "red mat", qty: 5 });
    expect(await getProduct("red mat")).toMatchObject({ stock: 15 });
  });

  it("refuses an unknown Urdu product instead of making a duplicate", async () => {
    const listProducts = await seed();
    const pos = createPosSession();
    expect(await pos.handle("پردہ کی قیمت دو سو کر دو")).toMatchObject({ kind: "answer" });
    expect(await pos.handle("haan")).toMatchObject({ kind: "answer" });
    expect(await listProducts()).toHaveLength(2);
  });
});
