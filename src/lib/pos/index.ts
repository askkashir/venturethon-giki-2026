import { normalizeLedgerItem } from "../parser";
import { findNumbers, normalizeWord } from "../parser/numbers";
import { findProductIn, matchItem, parseWithCatalog } from "../catalog-match";
import { MAX_AMOUNT, saleMargin } from "../costing";
import { MAX_TEXT_LENGTH } from "../parser/safety";
import { addEntry, adjustStock, getProduct, listProducts, setProductPrice, setProductStock, type Product } from "../store";
import type { NewEntry, ParseResult } from "../types";
import { parsePosAmount, parsePosIntent, type PosIntent } from "./intent";
import { answerQuery, money, say, type PosMessage, type PosQuery } from "./report";

export { parsePosIntent } from "./intent";
export type { PosIntent } from "./intent";
export type { PosMessage } from "./report";

type Source = NewEntry["source"];
type PriceIntent = Extract<PosIntent, { kind: "set_price" }>;
type StockIntent = Extract<PosIntent, { kind: "adjust_stock" }>;
type DraftIntent = PriceIntent | StockIntent | PosQuery;

export type PosReply =
  | { kind: "entry"; entry: ParseResult; source: Source; canConfirmByVoice: boolean; message: PosMessage }
  | { kind: "confirmation" | "clarification" | "answer" | "saved" | "error"; message: PosMessage };

type Pending =
  | { kind: "entry"; input: NewEntry }
  | { kind: "price"; item: string; price: number }
  | { kind: "stock"; item: string; delta: number; mode: "add" | "set" };

function clarification(intent: DraftIntent): PosMessage {
  if (intent.missing.some((field) => field === "item")) return say("Which item?", "کون سی چیز؟");
  if (intent.kind === "set_price") return say("What should the new unit price be?", "فی یونٹ نئی قیمت کیا ہو؟");
  if (intent.kind === "adjust_stock") return intent.mode === "set"
    ? say("What is the current stock count?", "اس وقت اسٹاک میں کتنے یونٹ ہیں؟")
    : say("How many units should I add or remove?", "کتنے یونٹ بڑھانے یا کم کرنے ہیں؟");
  return say("Which customer?", "کون سا گاہک؟");
}

type Resolvable = Exclude<PosIntent, { kind: "confirm" } | { kind: "cancel" }>;
const hasUrdu = (text: string) => /[؀-ۿ]/.test(text);
const stockQuestion = /kitn|baaki|baqi|bache|bachay|کتن|باقی|بچے|بچی|بچا/i;

/**
 * Product names are always stored in English. Map whatever was heard ("بلیک کارپٹ", "kala carpet")
 * to a catalog product, or say so. Urdu letters that match nothing are never saved as a new product.
 */
function resolveProducts(
  intent: Resolvable, text: string, products: Product[], source: Source,
): { intent: Resolvable } | { refuse: PosMessage } {
  if (intent.kind === "unsupported" && stockQuestion.test(text)) {
    const hit = findProductIn(text, products);
    if (hit) return { intent: { kind: "query", metric: "stock", period: "all", item: hit.item, party: null, missing: [], heardText: text } };
  }
  if (intent.kind === "record_entry") {
    if (source === "sample" || !products.length) return { intent };
    const entry = parseWithCatalog(text, products);
    const found = entry.fields.type === "sale" || entry.fields.type === "purchase";
    return { intent: found && findProductIn(text, products) ? { ...intent, entry } : intent };
  }
  const hasItem = intent.kind === "set_price" || intent.kind === "adjust_stock" ||
    (intent.kind === "query" && (intent.metric === "price" || intent.metric === "stock" || intent.metric === "sales"));
  if (!hasItem) return { intent };
  const item = intent.item;
  const hit = (item ? matchItem(item, products) : null) ?? findProductIn(text, products);
  if (hit) {
    return { intent: { ...intent, item: hit.item, missing: (intent.missing as string[]).filter((m) => m !== "item") } as Resolvable };
  }
  if (item && hasUrdu(item)) {
    return { refuse: say(
      `I don't have "${item}" in the products. Add it on the Products page with its English name.`,
      `"${item}" پروڈکٹس میں نہیں ہے۔ اسے پروڈکٹس صفحے پر انگریزی نام سے شامل کریں۔`,
    ) };
  }
  return { intent };
}

function fillMissing(intent: DraftIntent, text: string): DraftIntent | null {
  if (intent.missing[0] === "price" && intent.kind === "set_price") {
    const price = parsePosAmount(text);
    return price !== null && Number.isSafeInteger(price) && price >= 0 ? { ...intent, price, missing: [] } : null;
  }

  if (intent.missing[0] === "delta" && intent.kind === "adjust_stock") {
    const amount = parsePosAmount(text);
    if (amount === null || amount < 0) return null;
    if (intent.mode === "set") return { ...intent, delta: amount, missing: [] };
    if (!intent.direction || amount === 0) return null;
    return { ...intent, delta: amount * intent.direction, missing: [] };
  }
  const item = normalizeLedgerItem(text);
  if (!item || item.length > 100 || /[?!؟،,;؛\d]/.test(text) || item.split(/\s+/).length > 5 || parsePosAmount(text) !== null) return null;

  if (intent.kind === "query") {
    return intent.missing[0] === "party"
      ? { ...intent, party: text.trim(), missing: intent.missing.filter((key) => key !== "party") }
      : { ...intent, item, missing: intent.missing.filter((key) => key !== "item") };
  }
  if (intent.kind === "set_price") return { ...intent, item, missing: intent.missing.filter((key) => key !== "item") };
  return { ...intent, item, missing: intent.missing.filter((key) => key !== "item") };
}

async function catalogTotal(entry: ParseResult, source: Source): Promise<ParseResult> {
  const { type, item, qty, total, unitPrice } = entry.fields;
  if (source === "sample" || type !== "sale" || total !== null || unitPrice !== null || !item || !qty || qty <= 0) return entry;
  // A number beyond the quantity may be an ambiguous spoken price.
  const normalized = normalizeWord(entry.heardText).trim();
  if (!/(?:^|\s)(?:becha|beche|bechi|bechein|becheen|sold|بیچا|بیچے|بیچی|بیچیں)[.!۔]*$/u.test(normalized)) return entry;
  const words = normalized.match(/[\p{L}\p{M}]+|-?\d+(?:\.\d+)?/gu) ?? [];
  if (findNumbers(words).length !== 1) return entry;
  if (words.some((word) => /^(rs|pkr|rupay|rupaye|rupees?|rate|price|qeemat|keemat|روپے|روپیہ|قیمت|ریٹ)$/u.test(word))) return entry;
  const product = await getProduct(item);
  if (!product || product.price === null) return entry;
  const computed = product.price * qty;
  if (!Number.isSafeInteger(computed) || computed <= 0) return entry;
  return {
    ...entry,
    fields: { ...entry.fields, total: computed, unitPrice: product.price },
    missing: entry.missing.filter((field) => field !== "total"),
  };
}

function entryInput(entry: ParseResult, source: Source): NewEntry | null {
  const { type, total, ...fields } = entry.fields;
  if (type === null || total === null || !Number.isSafeInteger(total) || total <= 0 || total > MAX_AMOUNT) return null;
  if ((type === "credit_given" || type === "credit_received") && !fields.party) return null;
  return { ...fields, type, total, source, heardText: entry.heardText };
}

async function describeEntry(input: NewEntry): Promise<PosMessage> {
  const labels = {
    sale: say("Sale", "فروخت"),
    purchase: say("Purchase", "خریداری"),
    expense: say("Expense", "خرچ"),
    credit_given: say("Credit given", "ادھار دیا"),
    credit_received: say("Credit received", "ادھار وصول"),
  };
  const label = labels[input.type];
  const detail = [input.qty, input.item ?? input.party].filter((value) => value !== null).join(" ");
  let extra = say("", "");
  if (input.type === "sale" && input.item && input.qty && input.source !== "sample") {
    const product = await getProduct(input.item);
    const margin = saleMargin(product?.cost, input.qty, input.total);
    if (margin.profit !== null) {
      const percentages = [
        margin.markupPercent !== null ? `${money(margin.markupPercent)}% on cost` : null,
        margin.marginPercent !== null ? `${money(margin.marginPercent)}% of sales` : null,
      ].filter(Boolean).join(", ");
      const percentagesUr = [
        margin.markupPercent !== null ? `لاگت پر ${money(margin.markupPercent)} فیصد` : null,
        margin.marginPercent !== null ? `فروخت پر ${money(margin.marginPercent)} فیصد` : null,
      ].filter(Boolean).join("، ");
      extra = margin.belowCost
        ? say(` Below cost: loss Rs ${money(-margin.profit)} (${percentages}).`, ` لاگت سے کم: نقصان ${money(-margin.profit)} روپے (${percentagesUr})۔`)
        : say(` Gross profit Rs ${money(margin.profit)} (${percentages}).`, ` مجموعی منافع ${money(margin.profit)} روپے (${percentagesUr})۔`);
    }
  }
  return say(
    `${label.en}${detail ? `, ${detail}` : ""}, Rs ${money(input.total)}.${extra.en} Say yes to save.`,
    `${label.ur}${detail ? `، ${detail}` : ""}، ${money(input.total)} روپے۔${extra.ur} محفوظ کرنے کے لیے ہاں کہیں۔`,
  );
}

/** A session holds at most one draft. Only a separate confirmation can write it. */
export function createPosSession() {
  let pending: Pending | null = null;
  let incomplete: DraftIntent | null = null;
  let busy = false;
  let version = 0;

  async function handle(text: string, source: Source = "voice"): Promise<PosReply> {
    if (busy) return { kind: "error", message: say("One moment, please.", "ذرا انتظار کریں۔") };
    // Security review SA-02: refuse oversized text before any parsing work starts.
    if (text.length > MAX_TEXT_LENGTH) {
      return { kind: "error", message: say("That is too long. Please say or type one short sentence.", "یہ بہت لمبا ہے۔ ایک چھوٹا جملہ بولیں یا لکھیں۔") };
    }
    busy = true;
    const turn = version;
    const setPending = (next: Pending) => { if (turn === version) pending = next; };

    try {
      let intent = parsePosIntent(text);
      if (intent.kind === "cancel") {
        reset();
        return { kind: "answer", message: say("Cancelled.", "منسوخ کر دیا۔") };
      }
      if (intent.kind === "confirm") {
        const draft = pending;
        if (!draft) {
          return incomplete
            ? { kind: "clarification", message: clarification(incomplete) }
            : { kind: "answer", message: say("There is nothing to confirm.", "تصدیق کے لیے کوئی حکم نہیں۔") };
        }

        if (draft.kind === "entry") await addEntry(draft.input);
        else if (draft.kind === "price") await setProductPrice(draft.item, draft.price);
        else if (draft.mode === "set") await setProductStock(draft.item, draft.delta);
        else await adjustStock(draft.item, draft.delta);
        reset();
        return { kind: "saved", message: say("Saved.", "محفوظ ہو گیا۔") };
      }

      if (incomplete && intent.kind === "record_entry" && intent.entry.fields.type === null) {
        const previous = incomplete;
        const filled = fillMissing(previous, text);
        if (!filled) return { kind: "clarification", message: clarification(previous) };
        intent = filled;
      }
      const resolved = resolveProducts(intent, text, await listProducts().catch(() => []), source);
      if ("refuse" in resolved) {
        pending = null;
        incomplete = null;
        return { kind: "answer", message: resolved.refuse };
      }
      intent = resolved.intent;
      pending = null;
      incomplete = null;

      if (intent.kind === "unsupported") {
        return { kind: "answer", message: say(
          "Try saying a sale, a new price, a stock change, or a question about your shop.",
          "فروخت، نئی قیمت، اسٹاک میں تبدیلی یا دکان کے بارے میں سوال کہیں۔",
        ) };
      }

      if (intent.kind === "record_entry") {
        const entry = await catalogTotal(intent.entry, source);
        let input = entryInput(entry, source);
        let problem: PosMessage | null = null;
        if (entry.fields.total !== null && entry.fields.total > MAX_AMOUNT) {
          problem = say("Amounts above Rs 1 crore cannot be saved. Check the amount.", "ایک کروڑ روپے سے زیادہ رقم محفوظ نہیں ہو سکتی۔ رقم چیک کریں۔");
        }
        if (input?.type === "sale" && input.source !== "sample" && input.item && input.qty) {
          const product = await getProduct(input.item);
          if (product && product.stockKnown !== false && input.qty > product.stock) {
            input = null;
            problem = say(`Insufficient stock for ${product.item}: ${money(product.stock)} available.`, `${product.item} کا اسٹاک ناکافی ہے: ${money(product.stock)} موجود ہیں۔`);
          }
        }
        if (input) setPending({ kind: "entry", input });
        return {
          kind: "entry", entry, source, canConfirmByVoice: input !== null,
          message: problem ?? (input ? await describeEntry(input) : say("Check the missing details before saving.", "محفوظ کرنے سے پہلے باقی تفصیل درج کریں۔")),
        };
      }

      if (source === "sample" && intent.kind !== "query") {
        return { kind: "answer", message: say("Demo commands cannot change the shop catalog.", "نمونہ دکان کا اسٹاک یا قیمت تبدیل نہیں کرتا۔") };
      }

      if (intent.missing.length > 0) {
        incomplete = intent;
        return { kind: "clarification", message: clarification(intent) };
      }
      if (intent.kind === "query") return { kind: "answer", message: await answerQuery(intent) };

      const { item } = intent;
      if (!item) return { kind: "clarification", message: clarification(intent) };
      if (intent.kind === "set_price" && intent.price !== null) {
        if (intent.price > MAX_AMOUNT) return { kind: "error", message: say("A price above Rs 1 crore cannot be saved.", "ایک کروڑ روپے سے زیادہ قیمت محفوظ نہیں ہو سکتی۔") };
        const product = await getProduct(item);
        setPending({ kind: "price", item, price: intent.price });
        const old = product?.price;
        const current = old == null ? say("", "") : say(` from Rs ${money(old)}`, ` ${money(old)} روپے سے`);
        return {
          kind: "confirmation",
          message: say(
            `Set ${item}'s price${current.en} to Rs ${money(intent.price)} per unit?`,
            `${item} کی فی یونٹ قیمت${current.ur} ${money(intent.price)} روپے مقرر کریں؟`,
          ),
        };
      }
      if (intent.kind === "adjust_stock" && intent.delta !== null) {
        const delta = intent.delta;
        const quantity = money(Math.abs(delta));
        setPending({ kind: "stock", item, delta, mode: intent.mode });
        if (intent.mode === "set") {
          return {
            kind: "confirmation",
            message: say(`Set ${item} stock to ${quantity} units?`, `${item} کا اسٹاک ${quantity} یونٹ مقرر کریں؟`),
          };
        }
        return {
          kind: "confirmation",
          message: delta > 0
            ? say(`Add ${quantity} units of ${item} to stock?`, `${item} کے ${quantity} یونٹ اسٹاک میں بڑھائیں؟`)
            : say(`Remove ${quantity} units of ${item} from stock?`, `${item} کے ${quantity} یونٹ اسٹاک سے کم کریں؟`),
        };
      }
      return { kind: "clarification", message: clarification(intent) };
    } catch (error) {
      const detail = error instanceof Error && error.message ? ` ${error.message}` : "";
      return { kind: "error", message: say(`I couldn’t complete that command.${detail}`, "یہ حکم پورا نہیں ہو سکا۔") };
    } finally {
      busy = false;
    }
  }

  function reset(): void {
    pending = null;
    incomplete = null;
    version++;
  }

  return { handle, reset };
}
