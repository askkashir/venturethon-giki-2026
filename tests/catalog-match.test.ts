import { describe, expect, it } from "vitest";
import { parseWithCatalog } from "../src/lib/catalog-match";
import type { Product } from "../src/lib/store";

const product = (item: string, price: number, stock: number): Product => ({ id: item, item, price, stock, createdAt: 0, stockKnown: true });
const catalog = [product("black carpet", 1000, 25), product("black box", 350, 40), product("4 liter box", 450, 30), product("steel bottle", 800, 12), product("red mat", 600, 20), product("white bucket", 300, 18)];

describe("parseWithCatalog", () => {
  it("reads an English sale of a catalog product and ignores its code", () => {
    const r = parseWithCatalog("customer bought black carpet 1122 for 1000", catalog);
    expect(r.fields).toMatchObject({ type: "sale", item: "black carpet", qty: 1, total: 1000 });
  });
  it("fills the amount from the catalog price", () => {
    const r = parseWithCatalog("customer bought two black box", catalog);
    expect(r.fields).toMatchObject({ type: "sale", item: "black box", qty: 2, total: 700 });
  });
  it("does not read the 4 in '4 liter box' as a quantity", () => {
    const r = parseWithCatalog("sold 4 liter box", catalog);
    expect(r.fields).toMatchObject({ type: "sale", item: "4 liter box", qty: 1, total: 450 });
  });
  it("matches Urdu-script spellings of the product words", () => {
    const r = parseWithCatalog("ایک بلیک کارپٹ بیچی ہزار کی", catalog);
    expect(r.fields.item).toBe("black carpet");
  });
  it("leaves unrelated sentences alone", () => {
    const r = parseWithCatalog("chai teen sau", catalog);
    expect(r.fields.item).not.toBe("black carpet");
  });
});

describe("Urdu mishearings of a product name", () => {
  it("reads 'do foltar box panch sau rupay' as 2 x 4 liter box", () => {
    const r = parseWithCatalog("دو فولٹر باکس پانچ سو روپئے", catalog);
    expect(r.fields).toMatchObject({ item: "4 liter box", qty: 2, total: 500 });
  });
});

describe("product names heard in Urdu letters, spelled many ways", () => {
  const cases: Array<[string, string, number, number]> = [
    ["دو فور لیٹر بالکس پانچ سو روپے", "4 liter box", 2, 500],
    ["دو فولٹر باکس پانچ سو روپئے", "4 liter box", 2, 500],
    ["دو چار لیٹر باکس پانچ سو", "4 liter box", 2, 500],
    ["تین بلیک کارپٹ تین ہزار", "black carpet", 3, 3000],
    ["ایک بلیک باکس بیچا", "black box", 1, 350],
    ["دو اسٹیل بوتل سولہ سو", "steel bottle", 2, 1600],
    ["ایک ریڈ میٹ چھ سو", "red mat", 1, 600],
    ["دو وائٹ بکٹ چھ سو", "white bucket", 2, 600],
  ];
  for (const [heard, item, qty, total] of cases) {
    it(heard, () => {
      expect(parseWithCatalog(heard, catalog).fields).toMatchObject({ item, qty, total });
    });
  }
  it("tells black box from black carpet", () => {
    expect(parseWithCatalog("ایک بلیک کارپٹ", catalog).fields.item).toBe("black carpet");
    expect(parseWithCatalog("ایک بلیک باکس", catalog).fields.item).toBe("black box");
  });
  it("does not invent a product in an ordinary sentence", () => {
    for (const s of ["چائے تین سو خرچہ", "احمد کو ڈھائی ہزار ادھار دیے", "تین سوٹ بیچے پینتالیس سو کے"]) {
      expect(parseWithCatalog(s, catalog).fields.item ?? "").not.toMatch(/carpet|box|bottle|mat|bucket/);
    }
  });
});

describe("each versus total", () => {
  it("treats the spoken amount as the price of one when it equals the catalog price", () => {
    const p = parseWithCatalog("پانچ ریڈ میٹ بیچے چھ سو", catalog).fields;
    expect(p).toMatchObject({ item: "red mat", qty: 5, total: 3000, unitPrice: 600 });
  });
  it("treats a different amount as the total, and 'each' as the price of one", () => {
    expect(parseWithCatalog("پانچ ریڈ میٹ بیچے ڈھائی ہزار", catalog).fields).toMatchObject({ qty: 5, total: 2500 });
    expect(parseWithCatalog("5 red mat becha 700 each", catalog).fields).toMatchObject({ qty: 5, total: 3500, unitPrice: 700 });
  });
});


it("does not invent a sale when only product and quantity were spoken", () => {
  const result = parseWithCatalog("red mat 2", catalog);
  expect(result.fields.type).toBeNull();
  expect(result.missing).toContain("type");
});

it("explicit total wins even when it equals the product unit price", () => {
  expect(parseWithCatalog("red mat 5 beche total 600", catalog).fields).toMatchObject({qty:5,total:600,unitPrice:120});
  expect(parseWithCatalog("red mat 5 beche 700 per piece", catalog).fields).toMatchObject({qty:5,total:3500,unitPrice:700});
});


describe("direct entry editor safety", () => {
  it.each([
    "red mat 2 beche 1200 nahi", "did I sell 2 red mat for 1200?",
    "kya do red mat beche 1200", "دو ریڈ میٹ بارہ سو کے نہیں بیچے",
    "suit ki qeemat mat badlo", "don't sell red mat 2 for 1200",
    "show red mat sales 1200", "red mat sale price 700 kar do",
    "can you sell two red mat for 1200", "red mat 2 beche 1200?",
  ])("requires a type correction for %s", (text) => {
    const parsed = parseWithCatalog(text, catalog);
    expect(parsed.fields.type).toBeNull();
    expect(parsed.missing).toContain("type");
  });
  it("still allows an actual sale of red mat and a paid electricity bill", () => {
    expect(parseWithCatalog("red mat 2 beche 1200", catalog).fields.type).toBe("sale");
    expect(parseWithCatalog("بجلی کا بل دو ہزار ادا کیا", catalog).fields).toMatchObject({type:"expense",total:2000});
  });
});


it.each([
  ["sold black carpet 800", 1, 800],
  ["2 black carpet sold total 1500", 2, 1500],
  ["customer bought black carpet 1122 for 1000", 1, 1000],
  ["sold black carpet sku 1122 for 800", 1, 800],
  ["black carpet sold 800", 1, 800],
  ["black carpet sold آٹھ سو", 1, 800],
])("preserves a custom sale amount and skips only clear SKU codes in %s", (text, qty, total) => {
  expect(parseWithCatalog(text, catalog).fields).toMatchObject({type:"sale",item:"black carpet",qty,total});
});
