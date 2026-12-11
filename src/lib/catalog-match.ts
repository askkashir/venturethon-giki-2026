import { parseUtterance } from "./parser";
import type { ParseResult } from "./types";
import type { Product } from "./store";

/** The Urdu speech model writes English product words in Urdu script; map them back. */
const URDU_SPELLINGS: Record<string, string> = {
  بلیک: "black", کارپٹ: "carpet", قالین: "carpet", باکس: "box", ڈبہ: "box", ڈبا: "box", لیٹر: "liter", لٹر: "liter",
  اسٹیل: "steel", فولٹر: "4 liter", فورلیٹر: "4 liter", فورٹر: "4 liter", فور: "4", چار: "4", سٹیل: "steel", بوتل: "bottle", ریڈ: "red", میٹ: "mat", وائٹ: "white", بالٹی: "bucket", بکٹ: "bucket",
};

const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((w) => (URDU_SPELLINGS[w] ?? w).split(" "));

/** A heard word counts as a SKU word when equal, or one is the plural/prefix of the other (carpets / carpet). */
const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));

/** The catalog product whose every name word is in `text`. Longest name wins. */
export function findProductIn(text: string, products: Product[]): Product | null {
  const heard = words(text).filter((w) => w !== "sku");
  let best: Product | null = null;
  let bestLen = 0;
  for (const product of products) {
    const name = words(product.item);
    if (!name.length || !name.every((n) => heard.some((h) => same(h, n)))) continue;
    if (name.length > bestLen) {
      best = product;
      bestLen = name.length;
    }
  }
  return best;
}

/** `text` with the product's name words (and the word "SKU") taken out, so its digits are not read as an amount. */
export function withoutProduct(text: string, product: Product): string {
  const name = words(product.item);
  const used = new Set<number>();
  let placed = false;
  const tokens = text.split(/(\s+)/);
  return tokens
    .map((token) => {
      const ws = words(token);
      if (!ws.length) return token;
      if (ws.length === 1 && ws[0] === "sku") return "";
      const picks: number[] = [];
      for (const w of ws) {
        const i = name.findIndex((n, idx) => !used.has(idx) && !picks.includes(idx) && same(w, n));
        if (i < 0) return token;
        picks.push(i);
      }
      picks.forEach((i) => used.add(i));
      // Keep one placeholder word so a count and an amount stay apart ("do <item> panch sau").
      if (placed) return "";
      placed = true;
      return "item";
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

const ENGLISH_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  twelve: 12, fifteen: 15, twenty: 20, thirty: 30, fifty: 50,
};

const digitsForEnglishNumbers = (text: string) =>
  text.replace(/\b[a-z]+\b/gi, (w) => String(ENGLISH_NUMBERS[w.toLowerCase()] ?? w));

/** A product's own code ("black carpet 1122") must not be read as a quantity or amount. */
function dropSkuCode(text: string, product: Product): string {
  const name = product.item.trim().split(/\s+/).pop() ?? "";
  const tail = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`(${tail}s?)\\s+(?:sku\\s*)?\\d{3,}\\b`, "i"), "$1");
}

/**
 * Parse a sentence that may name a catalog product ("customer bought black carpet 1122 for 1000").
 * The product name wins over the parser's guess, its code is ignored, and a missing amount
 * falls back to the catalog price. Returns the plain parse when no product is named.
 */
export function parseWithCatalog(text: string, products: Product[] | null | undefined): ParseResult {
  const plain = parseUtterance(text);
  const named = products ? findProductIn(text, products) : null;
  if (!named) return plain;
  const again = parseUtterance(digitsForEnglishNumbers(withoutProduct(dropSkuCode(text, named), named)));
  const type = /\b(customer|sold|sell|sale|gaahak|گاہک)\b/i.test(text) ? "sale" : (again.fields.type ?? plain.fields.type ?? "sale");
  if (type !== "sale" && type !== "purchase") return plain;
  // A small lone number with no price word ("two black box") is a count, not an amount.
  const lone = again.fields.qty == null && again.fields.total != null && again.fields.total <= 99 &&
    !/\b(for|rs|rupees?|rupay|ka|ke|ki)\b|روپے|کا|کے|کی/i.test(text);
  const qty = lone ? (again.fields.total as number) : (again.fields.qty ?? 1);
  const total = lone ? (named.price != null ? named.price * qty : null) : (again.fields.total ?? (named.price != null ? named.price * qty : null));
  return {
    ...again,
    fields: { ...again.fields, type, item: named.item, qty, total },
    missing: again.missing.filter((m) => m !== "item" && m !== "type" && !(m === "total" && total != null)),
  };
}

/** Loose match of an item field to the catalog (exact name first, then word match). */
export function matchItem(item: string, products: Product[]): Product | null {
  const key = item.trim().toLowerCase();
  if (!key) return null;
  return products.find((p) => p.item.toLowerCase() === key) ?? findProductIn(item, products);
}

export const DEMO_PRODUCTS: { item: string; price: number; stock: number }[] = [
  { item: "black carpet", price: 1000, stock: 25 },
  { item: "black box", price: 350, stock: 40 },
  { item: "4 liter box", price: 450, stock: 30 },
  { item: "steel bottle", price: 800, stock: 12 },
  { item: "red mat", price: 600, stock: 20 },
  { item: "white bucket", price: 300, stock: 18 },
];
