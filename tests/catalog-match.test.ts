import { describe, expect, it } from "vitest";
import { parseWithCatalog } from "../src/lib/catalog-match";
import type { Product } from "../src/lib/store";

const product = (item: string, price: number, stock: number): Product => ({ id: item, item, price, stock, createdAt: 0, stockKnown: true });
const catalog = [product("black carpet", 1000, 25), product("black box", 350, 40), product("4 liter box", 450, 30)];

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
