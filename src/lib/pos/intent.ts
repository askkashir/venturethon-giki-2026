import { normalizeLedgerItem, parseUtterance } from "../parser";
import { findNumbers, normalizeWord, type NumberSpan } from "../parser/numbers";
import type { ParseResult } from "../types";

export type PosQueryMetric =
  | "price" | "stock" | "profit" | "sales" | "credit"
  | "money_in" | "money_out" | "expenses" | "purchases" | "customers";
export type PosQueryPeriod = "today" | "week" | "all";

type Intent =
  | { kind: "set_price"; item: string | null; price: number | null; missing: ("item" | "price")[] }
  | { kind: "adjust_stock"; mode: "add" | "set"; direction?: 1 | -1; item: string | null; delta: number | null; missing: ("item" | "delta")[] }
  | { kind: "query"; metric: PosQueryMetric; period: PosQueryPeriod; item: string | null; party: string | null; missing: ("item" | "party")[] }
  | { kind: "confirm" }
  | { kind: "cancel" }
  | { kind: "record_entry"; entry: ParseResult }
  | { kind: "unsupported"; missing: ["command"] };

export type PosIntent = Intent & { heardText: string };

const wordsFrom = (words: string) => new Set(normalizeWord(words).split(" "));

const yes = new Set([
  "yes", "confirm", "haan", "han", "ji", "ji haan", "ji han", "theek hai",
  "ہاں", "جی", "جی ہاں", "ٹھیک ہے",
]);
const no = new Set([
  "no", "cancel", "nahi", "nahin", "naheen", "ji nahi", "mat karo",
  "نہیں", "جی نہیں", "منسوخ", "رہنے دو", "مت کرو",
]);

const priceWords = wordsFrom("price prices qeemat qimat keemat kimmat rate قیمت دام ریٹ");
const stockWords = wordsFrom("stock inventory stok اسٹاک سٹاک ذخیرہ");
const profitWords = wordsFrom("profit profits munafa munaafa nafa منافع نفع فائدہ");
const salesWords = wordsFrom("sale sales revenue farokht farookht bikri bikree bikray فروخت سیل بکری");
const saleVerbs = wordsFrom("becha beche bechi bechein becheen sold بیچا بیچے بیچی بیچیں");
const creditWords = wordsFrom("credit udhaar udhar debt dues ادھار بقایا قرض");
const expenseWords = wordsFrom("expenses expense kharcha kharch kharchay kharche expens bill bijli bijlee bijly electricity kiraya keraya rent خرچ خرچہ خرچا اخراجات ایکسپینس ایکسپنس بل بجلی کرایہ");
const purchaseWords = wordsFrom("purchases purchase kharid khareed khareeda kharida خرید خریداری خریدا");
const customerWords = wordsFrom("customers customer grahak gahak گاہک گاہکوں صارف صارفین");

const questions = wordsFrom("what how which when tell show check report kitna kitni kitnay kitne batao bataen bataiye dikhao dikhaen بتاؤ بتائیں بتاو دکھاؤ دکھائیں کتنا کتنی کتنے کون کیا کس kya kis kaun");
const priceActions = wordsFrom("set put update change make fix increase decrease raise lower reduce kar karo kardo kardain badal badlo badlein barhao badhao barha badha ghata ghatao kam lagao مقرر تبدیل بدل بدلو بڑھاؤ بڑھا گھٹا گھٹاؤ کم لگاؤ کر کرو کریں کردو کردیں");
const stockAdd = wordsFrom("add increase restock receive mazeed مزید aagaye aagae aaya aya aai آگئے آگئی aaye aye aayi ai pohanche pohnche barhao badhao barha badha jama شامل اضافہ بڑھاؤ بڑھا آیا آئے آۓ آئی آئے آئی پہنچے جمع");
const stockRemove = wordsFrom("remove decrease reduce subtract kam ghata ghatao ghatayo کم گھٹا گھٹاؤ نکالو نکال");
const stockSet = wordsFrom("set update make kar karo kardo kardain rakho مقرر کر کرو کریں کردو کردیں رکھو");
const relativePrice = wordsFrom("increase decrease raise lower reduce barhao badhao barha badha ghata ghatao بڑھاؤ بڑھا گھٹاؤ گھٹا کم");
const targetPrice = wordsFrom("to tak تک");
const negations = wordsFrom("no not dont never nahi nahin naheen مت نہیں نہ");
// "mat" is a negation only before a verb: "red mat" is a product.
const matNegation = /(?:^| )mat (?:kar|karo|kardo|karna|do|dena|de|dein|bhejo|badlo|badal|badlein|badhao|barhao|ghatao|hatao|nikalo|lagao|rakho)(?: |$)/;
const currency = wordsFrom("rupee rupees rs pkr rupay rupaye rupye روپے روپیہ روپیے روپئے");
const dozens = wordsFrom("darjan dozen dozens درجن");
const quantityUnits = wordsFrom("piece pieces pc pcs unit units kilo kg kilogram meter metre gaz litre liter عدد پیس کلو کلوگرام میٹر گز لیٹر");
const verbsBeforeDo = wordsFrom("kar badal bana barha badha ghata jama daal kr کر بدل بنا بڑھا گھٹا جمع ڈال");
const today = wordsFrom("aaj aj today آج");
const week = wordsFrom("haftay hafte haftae hafta week ہفتہ ہفتے");
const all = wordsFrom("overall total ever lifetime kul kulmilakar کل مجموعی");
const queryFiller = wordsFrom("hai hain he hey hua hui huay huye ho left remaining available much many is are was were did do me i we my our the this aaj aj today haftay hafte haftae hafta week overall total ever lifetime kul kulmilakar باقی بچا بچے بچی موجود ہے ہیں ہوا ہوئی ہوئے آج ہفتہ ہفتے مجموعی کل");
const grammar = wordsFrom("naya naye nayi maal مال نئے a an the mera meri mere ہمارا ہمارے میرے میرا میری my our please now just of to at for by from into and current new want ka ki ke kay ko ne par pe se mein main tak aur do dein dena dijiye dijye karo kardo kardain dein bas ab کا کی کے کو نے پر پہ سے میں تک اور دو دیں دیجئے دیجیے کرو کریں کردو کردیں ابھی نیا نئی والا والی والے");
const alternatives = wordsFrom("or ya یا");

const has = (words: string[], set: ReadonlySet<string>) => words.some((word) => set.has(word));

function tokenize(text: string): string[] {
  const normalized = normalizeWord(text).replace(/−/g, "-").replace(/\bdon['’]t\b/g, "dont");
  return (normalized
    // "aa gaye" / "آ گئے" = "arrived": join so it reads as one stock word.
    .replace(/(?:^| )(?:aa|a|آ) (?:gaye|gae|gai|gayi|گئے|گئی)(?= |$)/g, " aagaye")
    .replace(/(?<=\d)[,،٬](?=\d{2,3}(?:\D|$))/g, "")
    .match(/[\p{L}\p{M}]+|[-+]?\d+(?:\.\d+)?/gu) ?? [])
    .map((word) => word.replace(/^\+(?=\d)/, ""));
}

function containsNumber(spans: NumberSpan[], index: number): boolean {
  return spans.some((span) => span.start <= index && index < span.end);
}

function capacityInProduct(words: string[], index: number): boolean {
  return /^(4|four|char|chaar|چار)$/.test(words[index]) &&
    /^(liter|litre|لیٹر)$/.test(words[index + 1] ?? "") &&
    /^(box|boxes|باکس|بالکس|ڈبہ|ڈبے)$/.test(words[index + 2] ?? "");
}

function commandNumbers(words: string[]): NumberSpan[] {
  // In "kar do" and "کر دو", do/دو is an imperative rather than the number two.
  return findNumbers(words.map((word, index) =>
    (/^(do|دو)$/.test(word) && verbsBeforeDo.has(words[index - 1])) ||
    capacityInProduct(words, index) ? "" : word));
}

/** Reads a standalone amount for a follow-up prompt, including grouped digits and Urdu sums. */
export function parsePosAmount(text: string): number | null {
  const words = tokenize(text).filter((word) => !currency.has(word));
  const spans = commandNumbers(words);
  if (spans.length !== 1 || spans[0].start !== 0 || spans[0].end !== words.length) return null;
  return spans[0].value;
}

function readName(words: string[], spans: NumberSpan[], excluded: ReadonlySet<string>[]): string | null {
  const tokens = words.filter((word, index) =>
    !containsNumber(spans, index) && !grammar.has(word) && !currency.has(word) &&
    !excluded.some((set) => set.has(word)) && /\p{L}/u.test(word));
  const name = tokens.join(" ");
  return name.length > 0 ? name : null;
}

function readProduct(words: string[], spans: NumberSpan[], excluded: ReadonlySet<string>[]): string | null {
  if (!spans.length && has(words, alternatives)) return null;
  if (has(words.slice(0, spans[0]?.start), alternatives)) return null;
  const name = readName(words, spans, [...excluded, alternatives]);
  return name && normalizeLedgerItem(name);
}

function singleValue(words: string[], spans: NumberSpan[]): NumberSpan | null {
  if (spans.length !== 1 || words.some((word, index) => /^-?\d/.test(word) && !containsNumber(spans, index) && !capacityInProduct(words, index))) return null;
  return spans[0];
}

function readPrice(words: string[], spans: NumberSpan[]): number | null {
  if (words.some((word, index) => /^-?\d/.test(word) && !containsNumber(spans, index) && !capacityInProduct(words, index))) return null;
  let value = singleValue(words, spans)?.value;
  if (spans.length === 2) {
    const between = words.slice(spans[0].end, spans[1].start).filter((word) => !currency.has(word));
    if (between.length === 1 && /^(se|to|tak|سے|تک)$/.test(between[0])) value = spans[1].value;
  }
  return value !== undefined && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function setPrice(words: string[], spans: NumberSpan[]): Intent {
  const item = readProduct(words, spans, [priceWords, priceActions]);
  const price = has(words, relativePrice) && !has(words, targetPrice) ? null : readPrice(words, spans);
  const missing: ("item" | "price")[] = [];
  if (item === null) missing.push("item");
  if (price === null) missing.push("price");
  return { kind: "set_price", item, price, missing };
}

function adjustStock(words: string[], spans: NumberSpan[]): Intent {
  const item = readProduct(words, spans, [stockWords, stockAdd, stockRemove, stockSet, dozens, quantityUnits]);
  const increase = has(words, stockAdd);
  const decrease = has(words, stockRemove);
  const mode = !increase && !decrease && has(words, stockSet) ? "set" : "add";
  const quantity = singleValue(words, spans);
  const count = quantity && quantity.value * (dozens.has(words[quantity.end]) ? 12 : 1);
  const validCount = count !== null && Number.isFinite(count) && Math.abs(count) <= Number.MAX_SAFE_INTEGER
    && !(increase && decrease) && !(increase && count < 0) && !(mode === "set" && count < 0);
  const delta = validCount && (mode === "set" || count !== 0) ? (decrease ? -Math.abs(count) : count) : null;
  const missing: ("item" | "delta")[] = [];
  if (item === null) missing.push("item");
  if (delta === null) missing.push("delta");
  const direction = increase && !decrease ? 1 : decrease && !increase ? -1 : undefined;
  return { kind: "adjust_stock", mode, direction, item, delta, missing };
}

const reportMetrics: [PosQueryMetric, ReadonlySet<string>][] = [
  ["price", priceWords], ["stock", stockWords], ["profit", profitWords], ["credit", creditWords],
  ["expenses", expenseWords], ["purchases", purchaseWords], ["customers", customerWords],
  ["sales", new Set([...salesWords, ...saleVerbs])],
];

const moneyWords = wordsFrom("money cash paisa paisay paise payment payments amount رقم پیسے پیسہ");
const moneyIn = wordsFrom("in received inflow aaya aya aaye وصول آیا آئے");
const moneyOut = wordsFrom("out paid outflow gaya gaye spent گیا گئے");
const ranking = wordsFrom("zyada zyaada ziada sabse best most top kam kamm زیادہ سب سے");
const creditFiller = wordsFrom("balance owed owe owes due outstanding remaining person par pe baqi بقیہ باقی");

function query(words: string[], spans: NumberSpan[]): Intent {
  if (has(words, wordsFrom("yesterday kal month mahina lastyear گزشتہ کل مہینہ سال"))) {
    // Urdu کل can also mean total. Only reject it as a day when no supported period was stated.
    if (!has(words, today) && !has(words, week) && !has(words, wordsFrom("total overall kul مجموعی"))) {
      return { kind: "unsupported", missing: ["command"] };
    }
  }
  // "most sold", "which is low": lists we do not answer by voice; the Report page shows them.
  if (has(words, ranking)) return { kind: "unsupported", missing: ["command"] };
  const hasMoney = has(words, moneyWords);
  const metric: PosQueryMetric | undefined = hasMoney && has(words, moneyIn) ? "money_in"
    : hasMoney && has(words, moneyOut) ? "money_out"
    : reportMetrics.find(([, keywords]) => has(words, keywords))?.[0];
  if (!metric) return { kind: "unsupported", missing: ["command"] };
  const period = has(words, week) ? "week" : has(words, today) ? "today" : has(words, all) ||
    metric === "stock" || metric === "price" || metric === "credit" || metric === "customers" ? "all" : "today";
  const topic = reportMetrics.find(([report]) => report === metric)?.[1];
  const productQuery = metric === "price" || metric === "stock" || metric === "sales";
  const expenseCategory = metric === "expenses"
    ? words.find((word) => /^(bijli|bijlee|bijly|electricity|بجلی|kiraya|keraya|rent|کرایہ)$/.test(word))
    : undefined;
  const item = expenseCategory ? normalizeLedgerItem(expenseCategory)
    : productQuery && topic ? readProduct(words, spans, [topic, queryFiller, questions, moneyWords, quantityUnits]) : null;
  const party = metric === "credit" ? readName(words, spans, [creditWords, creditFiller, queryFiller, questions, moneyWords]) : null;
  return { kind: "query", metric, period, item, party, missing: (metric === "price" || metric === "stock") && item === null ? ["item"] : [] };
}

function parse(text: string): Intent {
  const words = tokenize(text);
  const phrase = words.join(" ");
  if (yes.has(phrase)) return { kind: "confirm" };
  if (no.has(phrase)) return { kind: "cancel" };
  if (has(words, negations) || matNegation.test(phrase) || /(?:^| )(?:na (?:karo|karna)|نہ (?:کرو|کرنا))(?: |$)/.test(phrase)) {
    return { kind: "unsupported", missing: ["command"] };
  }

  const spans = commandNumbers(words);
  const changesPrice = has(words, priceWords) && has(words, priceActions);
  const addsStock = has(words, stockAdd);
  const removesStock = has(words, stockRemove);
  const changesStock = has(words, stockWords) && (addsStock || removesStock || has(words, stockSet));
  // "ادا کیا" is a completed payment; only that کیا is past tense, not "what?".
  const questionWords = words.filter((word, index) => !(word === "کیا" && words[index - 1] === "ادا"));
  const isQuestion = has(questionWords, questions) || /[?؟]/.test(text);
  if (isQuestion) {
    if (changesPrice || (changesStock && !has(words, queryFiller))) return { kind: "unsupported", missing: ["command"] };
    return query(words, spans);
  }
  if (changesPrice && changesStock) return { kind: "unsupported", missing: ["command"] };
  if (changesPrice) return setPrice(words, spans);
  const ledgerTopics = [moneyWords, purchaseWords, saleVerbs, creditWords, expenseWords];
  if (changesStock || ((addsStock || removesStock) && !ledgerTopics.some((topic) => has(words, topic)))) {
    return adjustStock(words, spans);
  }
  const entry = parseUtterance(text);
  if (entry.fields.type !== null) return { kind: "record_entry", entry };
  if (has(words, priceWords) || has(words, stockWords) || has(words, profitWords) || has(words, salesWords) || has(words, customerWords) || has(words, expenseWords) || has(words, creditWords)) {
    return spans.length === 0 ? query(words, spans) : { kind: "unsupported", missing: ["command"] };
  }
  return { kind: "record_entry", entry };
}

export function parsePosIntent(heardText: string): PosIntent {
  return { ...parse(heardText), heardText };
}
