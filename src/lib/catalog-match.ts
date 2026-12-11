import { parseUtterance } from "./parser";
import { findNumbers, normalizeWord } from "./parser/numbers";
import { isLedgerStatement } from "./parser/safety";
import type { ParseResult } from "./types";
import type { Product } from "./store";

/*
 * Product names are English ("4 liter box") but the speech model writes what it hears in Urdu
 * letters, and spells it differently each time (باکس, بالکس, فولٹر, فور لیٹر). So names are
 * matched by sound: both scripts become a consonant skeleton ("box" -> "bks", "بالکس" -> "blks")
 * and the closest product within a small edit distance wins.
 */

const URDU_SOUND: Record<string, string> = {
  ب: "b", پ: "p", ت: "t", ٹ: "t", ط: "t", ث: "s", س: "s", ص: "s", ج: "j", چ: "c", خ: "k",
  د: "d", ڈ: "d", ذ: "z", ز: "z", ض: "z", ظ: "z", ژ: "z", ر: "r", ڑ: "r", ش: "S", غ: "g",
  ف: "f", ق: "k", ک: "k", ك: "k", گ: "g", ل: "l", م: "m", ن: "n", ں: "n",
};

/** Urdu words that mean a product word rather than sound like it. */
const URDU_MEANING: Record<string, string> = {
  قالین: "carpet", ڈبہ: "box", ڈبا: "box", ڈبے: "box", بالٹی: "bucket", بوتل: "bottle", چار: "4",
  کالا: "black", کالی: "black", کالے: "black", لال: "red", سفید: "white", نیلا: "blue", نیلی: "blue",
  ہرا: "green", ہری: "green", پیلا: "yellow", پیلی: "yellow", چٹائی: "mat",
  چٹائیاں: "mat", چٹایاں: "mat", بالٹیاں: "bucket", بالٹین: "bucket",
  ڈبوں: "box", ڈبیاں: "box", بوتلیں: "bottle", بوتلوں: "bottle", قالینوں: "carpet", سوٹس: "suit",
};

/** Roman Urdu words that mean a product word ("kala carpet" is the "black carpet"). */
const LATIN_MEANING: Record<string, string> = {
  kala: "black", kali: "black", kaala: "black", laal: "red", lal: "red", safed: "white", safaid: "white",
  neela: "blue", nila: "blue", hara: "green", hari: "green", peela: "yellow", pila: "yellow",
  dabba: "box", botal: "bottle", balti: "bucket", qaleen: "carpet", kaleen: "carpet",
  chatai: "mat", chattai: "mat", chataiyan: "mat",
  kalay: "black", kaalay: "black", kaali: "black", dabbay: "box", dabbe: "box", dabbo: "box",
  baltian: "bucket", baltiyan: "bucket", bottles: "bottle", botlein: "bottle",
  carpets: "carpet", boxes: "box", mats: "mat", buckets: "bucket", suits: "suit", litre: "liter",
};

/** Spoken forms of digits that appear inside product names ("4 liter box"). */
const DIGIT_SOUNDS: Record<string, string[]> = {
  "1": ["1", "one", "ek"], "2": ["2", "two", "do"], "3": ["3", "three", "teen"], "4": ["4", "four", "char"],
  "5": ["5", "five", "panch"], "6": ["6", "six", "che"], "8": ["8", "eight", "aath"], "10": ["10", "ten", "das"],
};

function urduKey(word: string): string {
  let out = "";
  [...word].forEach((ch, i) => {
    if (ch === "و") out += i === 0 ? "v" : "";
    else if (ch === "ہ" || ch === "ح" || ch === "ھ") out += i === 0 ? "h" : "";
    else out += URDU_SOUND[ch] ?? (/\d/.test(ch) ? ch : "");
  });
  return out;
}

function latinKey(word: string): string {
  const w = word
    .toLowerCase()
    .replace(/wh/g, "v").replace(/ch/g, "c").replace(/sh/g, "S").replace(/th/g, "t").replace(/ph/g, "f")
    .replace(/ck/g, "k").replace(/x/g, "ks").replace(/[cq]/g, "k").replace(/w/g, "v");
  return w[0] === "h" ? "h" + w.slice(1).replace(/[aeiouyh]/g, "") : w.replace(/[aeiouyh]/g, "");
}

/** Consonant skeleton of one heard word, in either script; repeated letters collapse. */
function soundKey(word: string): string {
  const clean = normalizeWord(word).replace(/[^\p{L}\p{N}]/gu, "");
  const meant = URDU_MEANING[clean] ?? LATIN_MEANING[clean.toLowerCase()];
  if (meant) return soundKey(meant);
  const key = /[؀-ۿ]/.test(clean) ? urduKey(clean) : latinKey(clean);
  return key.replace(/(.)\1+/g, "$1");
}

/** Every way the product's name may sound: "4 liter box" -> "4ltrbks", "frltrbks", "crltrbks". */
function nameKeys(item: string): string[] {
  let keys = [""];
  for (const word of item.trim().split(/\s+/)) {
    const forms = (DIGIT_SOUNDS[word] ?? [word]).map(soundKey);
    keys = keys.flatMap((k) => forms.map((f) => k + f));
  }
  return keys.map((k) => k.replace(/(.)\1+/g, "$1"));
}

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

const allowedEdits = (length: number) => (length <= 3 ? 0 : length <= 5 ? 1 : length <= 8 ? 2 : 3);

interface Span {
  product: Product;
  start: number;
  end: number;
}

/** The product whose name sounds closest to some run of words in `text`, and where it sits. */
function findSpan(tokens: string[], products: Product[]): Span | null {
  const keys = tokens.map(soundKey);
  let best: (Span & { score: number }) | null = null;
  for (const product of products) {
    const variants = nameKeys(product.item).filter(Boolean);
    const size = product.item.trim().split(/\s+/).length;
    for (let start = 0; start < tokens.length; start++) {
      if (!keys[start]) continue;
      for (let len = 1; len <= Math.min(size + 1, 4) && start + len <= tokens.length; len++) {
        const heard = keys.slice(start, start + len).join("").replace(/(.)\1+/g, "$1");
        for (const name of variants) {
          const distance = editDistance(heard, name);
          if (distance > allowedEdits(name.length)) continue;
          // Closer wins; on a tie the longer, more specific name wins ("black box" over "box").
          const score = 1 - distance / Math.max(name.length, heard.length) + name.length / 1000;
          if (!best || score > best.score) best = { product, start, end: start + len, score };
        }
      }
    }
  }
  return best;
}

/** The catalog product named somewhere in `text`, if any. */
export function findProductIn(text: string, products: Product[]): Product | null {
  return findSpan(text.split(/\s+/).filter(Boolean), products)?.product ?? null;
}

const EACH_WORDS = new Set(["each", "har", "fi", "per", "فی", "ہر"]);
const TOTAL_WORDS = new Set(["total", "altogether", "kul", "کل", "مجموعی", "ٹوٹل"]);

const ENGLISH_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  twelve: 12, fifteen: 15, twenty: 20, thirty: 30, fifty: 50,
};

const digitsForEnglishNumbers = (text: string) =>
  text.replace(/\b[a-z]+\b/gi, (w) => String(ENGLISH_NUMBERS[w.toLowerCase()] ?? w));

/**
 * Parse a sentence that may name a catalog product, in any order: "do 4 liter box panch sau",
 * "customer bought black carpet 1122 for 1000". The product name wins over the parser's guess,
 * the SKU code after it is ignored, and a missing amount falls back to the catalog price.
 */
export function parseWithCatalog(text: string, products: Product[] | null | undefined): ParseResult {
  const plain = parseUtterance(text);
  if (!isLedgerStatement(text)) return plain;
  const tokens = text.split(/\s+/).filter(Boolean);
  const span = products?.length ? findSpan(tokens, products) : null;
  if (!span) return plain;
  const named = span.product;
  let after = span.end;
  const explicitSku = /^sku$/i.test(tokens[after] ?? "");
  if (explicitSku) after++;
  // Legacy demo: "carpet 1122 for 1000". A lone amount is never a SKU.
  const legacySku = /^\d{3,}$/.test(tokens[after] ?? "") && /^for$/i.test(tokens[after + 1] ?? "") &&
    /^\d/.test(tokens[after + 2] ?? "");
  if ((explicitSku || legacySku) && /^\d{3,}$/.test(tokens[after] ?? "")) after++;
  const before = span.start > 0 && /^sku$/i.test(tokens[span.start - 1]) ? span.start - 1 : span.start;
  // One placeholder word keeps a count and an amount apart ("do <item> panch sau").
  const rest = [...tokens.slice(0, before), "item", ...tokens.slice(after)].join(" ");
  const again = parseUtterance(digitsForEnglishNumbers(rest));
  const type = /\b(customer|sold|sell|sale|gaahak)\b|گاہک/i.test(text) ? "sale" : (again.fields.type ?? plain.fields.type);
  if (type !== null && type !== "sale" && type !== "purchase") return plain;
  // A small lone number with no price word ("two black box") is a count, not an amount.
  const lone = again.fields.qty == null && again.fields.total != null && again.fields.total <= 99 &&
    !/\b(for|rs|rupees?|rupay|ka|ke|ki)\b|روپے|روپئے|کا|کے|کی/i.test(text);
  const restWords: string[] = normalizeWord(digitsForEnglishNumbers(rest)).match(/[\p{L}\p{M}]+|-?\d+(?:\.\d+)?/gu) ?? [];
  const numberSpans = findNumbers(restWords);
  // "sold carpet 800": an amount immediately after the name is not 800 pieces.
  const trailingAmount = again.fields.total == null && again.fields.qty != null && again.fields.qty >= 100 &&
    numberSpans.length === 1 && numberSpans[0].start === restWords.indexOf("item") + 1 &&
    !/^(pieces?|pcs?|units?|عدد|پیس|کلو|kg|meter|میٹر)$/u.test(restWords[numberSpans[0].end] ?? "")
    ? again.fields.qty : null;
  const qty = trailingAmount != null ? 1 : lone ? (again.fields.total as number) : (again.fields.qty ?? 1);
  const priced = named.price != null ? named.price * qty : null;
  // The spoken number is the price of one when it is the catalog price or "each/har/فی" is said.
  const spoken = trailingAmount ?? (lone ? null : again.fields.total);
  const totalSaid = tokens.some((w) => TOTAL_WORDS.has(normalizeWord(w)));
  const eachSaid = tokens.some((w) => EACH_WORDS.has(normalizeWord(w)));
  // parseUtterance already multiplies a price beside per/فی. Never multiply it twice.
  const parserMultiplied = /(?:^|\s)(?:per|فی)(?:\s|$)/u.test(normalizeWord(rest)) && again.fields.qty != null;
  const unitSpoken = parserMultiplied ? again.fields.unitPrice : spoken;
  const each = unitSpoken != null && qty > 1 && !totalSaid && (unitSpoken === named.price || eachSaid);
  const total = each ? unitSpoken * qty : (spoken ?? priced);
  const unitPrice = each ? unitSpoken : total != null && qty > 0 ? total / qty : null;
  return {
    ...again,
    fields: { ...again.fields, type, item: named.item, qty, total, unitPrice },
    missing: again.missing.filter((m) => m !== "item" && !(m === "type" && type !== null) && !(m === "total" && total != null)),
  };
}

/** Loose match of an item field to the catalog (exact name first, then by sound). */
export function matchItem(item: string, products: Product[]): Product | null {
  const key = item.trim().toLowerCase();
  if (!key) return null;
  return products.find((p) => p.item.toLowerCase() === key) ?? findProductIn(item, products);
}

export const DEMO_PRODUCTS: { item: string; price: number; cost: number; stock: number }[] = [
  { item: "black carpet", price: 1000, cost: 650, stock: 25 },
  { item: "black box", price: 350, cost: 220, stock: 40 },
  { item: "4 liter box", price: 450, cost: 300, stock: 30 },
  { item: "steel bottle", price: 800, cost: 520, stock: 12 },
  { item: "red mat", price: 600, cost: 380, stock: 20 },
  { item: "white bucket", price: 300, cost: 190, stock: 18 },
];
