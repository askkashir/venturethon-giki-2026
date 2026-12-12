import { recordTiming } from "../device-meter";
import type { EntryType, ParseResult } from "../types";
import { findNumbers, normalizeWord, type NumberSpan } from "./numbers";
import { isLedgerStatement } from "./safety";

const sales = new Set("becha beche bechi bechein becheen bechiin bika bikay bikey sold بیچا بیچے بیچی بیچیں بیچین بیچ بکا بکے بکی بکیں".split(" "));
const purchases = new Set("khareeda khareede khareedi kharida kharide kharidi liya liye leen mangwaya mangwaye mangwai bought خریدا خریدے خریدی خریدیں لیا لیے منگوایا منگوائے منگوائی".split(" "));
const expenses = new Set("expense expenses expens kharcha kharch kharchay kharche kiraya keraya bill bijli bijlee bijly electricity rent خرچہ خرچا خرچ اخراجات ایکسپینس ایکسپنس کرایہ بل بجلی".split(" "));
const credit = new Set("udhaar udhar credit قرض ادھار".split(" "));
const repayments = new Set("wapas wapis واپس".split(" "));
const connectors = new Set("ka ke ki kay ko ne mein main pe par se aur for of کا کے کی کو نے میں پہ پر سے اور".split(" "));
const money = new Set("rs pkr rupee rupees rupay rupaye rupye paisay paise روپے روپیہ روپیے روپئے پیسے".split(" "));
const payments = new Set("diya diye die di dee diyee diyaay paid gave given give ada payment دیا دی دیے دیئے ادا".split(" "));
const pieceWords = new Set("piece pieces pcs pc پیس عدد".split(" "));
const unitByWord = new Map([
  ["kilo", "kg"], ["kg", "kg"], ["kilogram", "kg"], ["کلو", "kg"], ["کلوگرام", "kg"],
  ["meter", "meter"], ["metre", "meter"], ["meters", "meter"], ["میٹر", "meter"], ["مٹر", "meter"],
  ["gaz", "gaz"], ["gaj", "gaz"], ["گز", "gaz"],
  ["darjan", "darjan"], ["dozen", "darjan"], ["درجن", "darjan"],
  ["litre", "litre"], ["liter", "litre"], ["litres", "litre"], ["لیٹر", "litre"],
]);
const itemAliases: Array<[string, string[]]> = [
  ["suit", ["suit", "suits", "سوٹ", "سوٹس"]],
  ["dupatta", ["dupatta", "dupatte", "dupattay", "dupattey", "dupattaay", "دوپٹہ", "دوپٹے", "دپٹہ", "دپٹے"]],
  ["kapra", ["kapra", "kapre", "kapray", "cloth", "کپڑا", "کپڑے"]],
  ["sugar", ["sugar", "cheeni", "chini", "چینی"]],
  ["topi", ["topi", "topiyan", "topian", "ٹوپی", "ٹوپیاں", "ٹوپیا"]],
  ["crochet bag", ["crochet bag", "crochet bags", "کروشیہ بیگ", "کروشیا بیگ", "کروشیے بیگ", "کروشی بیگ"]],
  ["rent", ["rent", "kiraya", "keraya", "کرایہ"]],
  ["electricity", ["electricity", "bijli", "bijlee", "bijly", "بجلی"]],
  ["gas", ["gas", "gass", "گیس"]],
  ["carpet", ["carpet", "carpets", "کارپٹ", "کارپٹس", "قالین"]],
  ["rice", ["rice", "chawal", "چاول"]],
  ["milk", ["milk", "doodh", "دودھ"]],
  ["flour", ["flour", "aata", "atta", "آٹا"]],
];
const partyAliases = new Map([["احمد", "Ahmed"], ["ahmed", "Ahmed"], ["ahmad", "Ahmed"], ["علی", "Ali"], ["ali", "Ali"]]);

/** Maps a spoken name (Urdu script or Roman) to the name stored in the ledger. */
export function canonicalParty(text: string): string {
  const name = normalizeWord(text).trim();
  return partyAliases.get(name) ?? text.trim();
}

const canonicalItems = new Map(itemAliases.flatMap(([item, aliases]) =>
  aliases.map((alias) => [normalizeWord(alias), item] as const)));

/** Utility categories are shared by recording and questions, including older full bill labels. */
export function expenseCategory(text: string): string | null {
  const words = normalizeWord(text).match(/[\p{L}\p{M}]+/gu) ?? [];
  const categories = new Set(["gas", "electricity", "rent"]);
  const found = new Set(words.map((word) => canonicalItems.get(word)).filter((item) => item && categories.has(item)));
  return found.size === 1 ? [...found][0]! : null;
}

/** Canonicalizes a complete product name while preserving descriptive words. */
export function normalizeLedgerItem(text: string): string {
  const name = normalizeWord(text).trim().replace(/\s+/g, " ");
  return canonicalItems.get(name) ?? name;
}

function entryType(words: string[]): EntryType | null {
  // A utility bill is an expense even when paid with "ادا کیا".
  if (words.some((word) => expenses.has(word))) return "expense";
  if ((words.some((word) => credit.has(word)) && words.some((word) => /^(received|repaid|returned)$/.test(word))) ||
      words.some((word) => repayments.has(word)) ||
      words.some((word, index) => word === "ada" || word === "ادا"
        ? words.slice(index + 1).some((next) => /^(kiye|kiay|kia|kiya|کیے|کئے|کیا)$/.test(next))
        : false)) return "credit_received";
  if (words.some((word, index) => credit.has(word) &&
      (words.some((next) => payments.has(next)) || words.some((next) => /^(ko|کو)$/.test(next)) || ["pe", "par", "پہ", "پر"].includes(words[index + 1])))) return "credit_given";
  if (words.some((word) => sales.has(word))) return "sale";
  if (words.some((word) => purchases.has(word))) return "purchase";
  return null;
}

function isFiller(word: string): boolean {
  return connectors.has(word) || money.has(word) || payments.has(word) ||
    sales.has(word) || purchases.has(word) || credit.has(word) || repayments.has(word) ||
    pieceWords.has(word) || unitByWord.has(word) || expenses.has(word) ||
    /^(maine|mainay|mene|humne|aaj|mera|meri|dukaan|dukan|shop|میں|ہم|آج|میرا|میری|دکان|دوکان|فروخت|خرید)$/.test(word);
}

function getParty(words: string[], spans: NumberSpan[]): string | null {
  const marker = words.findIndex((word, index) => index > 0 &&
    /^(ko|ne|se|کو|نے|سے)$/.test(word) && !isFiller(words[index - 1]) &&
    !spans.some((span) => span.start <= index - 1 && index - 1 < span.end));
  if (marker < 1) {
    // English credit names need an explicit relation; a loose noun must not become a person.
    const englishMarker = words.findIndex((word) => /^(to|from)$/.test(word));
    const gave = words.findIndex((word) => /^(gave|give)$/.test(word));
    const creditAt = words.findIndex((word) => credit.has(word));
    const candidates = englishMarker >= 0 ? words.slice(englishMarker + 1)
      : gave >= 0 && creditAt > gave ? words.slice(gave + 1, creditAt) : [];
    const nameWords = candidates.filter((word) => !isFiller(word) && !/^-?\d/.test(word));
    if (!nameWords.length || nameWords.length > 4) return null;
    const name = nameWords.join(" ");
    return canonicalParty(name).replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  }
  let start = marker - 1;
  while (start > 0 && !isFiller(words[start - 1]) &&
    !spans.some((span) => span.start <= start - 1 && start - 1 < span.end)) start--;
  const name = words.slice(start, marker).join(" ");
  return partyAliases.get(name) ?? name.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function getItem(words: string[], spans: NumberSpan[], type: EntryType | null): string | null {
  if (type === "credit_given" || type === "credit_received") return null;
  if (type === "expense") return expenseCategory(words.join(" "));
  const phrase = ` ${words.join(" ")} `;
  for (const [item, aliases] of itemAliases) {
    if (aliases.some((alias) => phrase.includes(` ${normalizeWord(alias)} `))) return item;
  }
  // Shruti sometimes writes the spoken "suit" as سود in the sale demo.
  if (type === "sale" && words.includes("سود")) return "suit";
  const candidates = words.filter((word, index) => !isFiller(word) &&
    !spans.some((span) => span.start <= index && index < span.end) && /\p{L}/u.test(word));
  return type || spans.length > 0 ? candidates.join(" ") || null : null;
}

function hasMoneyMarker(words: string[], span: NumberSpan): boolean {
  return money.has(words[span.start - 1]) || money.has(words[span.end]) ||
    /^(ka|ke|ki|kay|کا|کے|کی)$/.test(words[span.end] ?? "");
}

function isPositiveWhole(amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0;
}

/** Mishearings of the speech model seen on real and synthetic audio: "suit becha" heard as "so be je". */
const HEARD_REPAIRS: Array<[RegExp, string]> = [
  [/(?<![\p{L}\p{M}])(?:سوٹ|سو)\s+(?:بے|بی|بیہ)\s*(?:جے|چے|جی|چی|جِ)(?![\p{L}\p{M}])/gu, "سوٹ بیچے"],
];

function repairHeard(text: string): string {
  return HEARD_REPAIRS.reduce((out, [pattern, fix]) => out.replace(pattern, fix), text);
}

export function parseUtterance(text: string): ParseResult {
  const started = performance.now();
  const words = repairHeard(normalizeWord(text))
    .replace(/(?<=\d)[,،٬](?=\d{2,3}(?:\D|$))/g, "")
    .match(/[\p{L}\p{M}]+|-?\d+(?:\.\d+)?/gu) ?? [];
  const type = isLedgerStatement(text) ? entryType(words) : null;
  const spans = findNumbers(words);
  const item = getItem(words, spans, type);
  const trade = type === "sale" || type === "purchase" || (type === null && item !== null);
  const perUnit = trade ? spans.find((span) => {
    const after = words.slice(span.end, span.end + 2);
    const before = words.slice(span.start - 2, span.start);
    return (/^(ka|ke|ki|kay|کا|کے|کی)$/.test(after[0] ?? "") &&
      /^(ek|aik|ایک|1)$/.test(after[1] ?? "")) ||
      /^(per|فی)$/.test(after[0] ?? "") || /^(per|فی)$/.test(before[0] ?? "");
  }) : undefined;
  const priceMarker = perUnit && /^(ka|ke|ki|kay|کا|کے|کی)$/.test(words[perUnit.end] ?? "")
    ? perUnit.end + 1 : -1;
  const candidates = spans.filter((span) => span.start !== priceMarker);
  const quantityCandidate = trade
    ? candidates.find((span) => span !== perUnit && !hasMoneyMarker(words, span))
    : undefined;
  const explicitQuantity = marketQuantity(words, quantityCandidate, item);
  const quantityBeforePrice = quantityCandidate && candidates.length === 2 &&
    quantityCandidate === candidates[0] && item !== null &&
    !perUnit && !candidates.some((span) => hasMoneyMarker(words, span));
  const qtySpan = explicitQuantity || quantityBeforePrice ? quantityCandidate : undefined;
  const prices = candidates.filter((span) => span !== qtySpan);
  const amount = prices.length === 1 ? prices[0] : undefined;
  const pricePerUnit = amount !== undefined && amount === perUnit;
  const unit = qtySpan ? unitByWord.get(words[qtySpan.end]) ?? null : null;
  const qty = qtySpan && qtySpan.value > 0 ? qtySpan.value * (unit === "darjan" ? 12 : 1) : null;
  const rawTotal = amount ? (pricePerUnit ? amount.value * (qty ?? NaN) : amount.value) : NaN;
  const total = isPositiveWhole(rawTotal) ? rawTotal : null;
  const unitPrice = pricePerUnit && amount && amount.value > 0 ? amount.value : total !== null && qty !== null ? total / qty : null;
  const fields = { type, item, qty, unit, unitPrice, total, party:
    type === "credit_given" || type === "credit_received" ? getParty(words, spans) : null };
  const missing: ParseResult["missing"] = [];
  if (type === null) missing.push("type");
  if (total === null) missing.push("total");
  const ms = performance.now() - started;
  recordTiming("parse", ms);
  return { fields, missing, confidence: missing.length === 0 ? 0.95 : missing.length === 1 ? 0.4 : 0, heardText: text, ms };
}

function marketQuantity(words: string[], span: NumberSpan | undefined, item: string | null): boolean {
  if (!span || !item) return false;
  const preceding = words[span.start - 1];
  const following = words[span.end];
  return (preceding !== undefined && !isFiller(preceding)) || unitByWord.has(following) || pieceWords.has(following) ||
    (following !== undefined && !isFiller(following));
}
