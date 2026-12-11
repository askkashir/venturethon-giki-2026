"use client";
import { matchItem, parseWithCatalog } from "@/lib/catalog-match";
import { saleMargin, type SaleCostSnapshot } from "@/lib/costing";
import { normalizeLedgerItem } from "@/lib/parser";
import { isLedgerStatement } from "@/lib/parser/safety";
import type { Product } from "@/lib/store";
import { useEffect, useId, useRef, useState } from "react";
import { parsePosIntent } from "@/lib/pos/intent";
import { MAX_TEXT_LENGTH } from "@/lib/parser/safety";
import { t, type Lang, type StringKey } from "@/content/strings";
import { ENTRY_TYPES, type Entry, type EntryType, type NewEntry, type ParseResult } from "@/lib/types";
import { Sheet } from "./Sheet";

export type EntrySheetMode = "confirm" | "type" | "edit";

interface Fields {
  type: EntryType | null;
  total: string;
  item: string;
  qty: string;
  party: string;
  unit: string | null;
  unitPrice: number | null;
}

const EMPTY: Fields = { type: null, total: "", item: "", qty: "", party: "", unit: null, unitPrice: null };

function fromParse(p: ParseResult): Fields {
  const f = p.fields;
  return {
    type: f.type,
    total: f.total != null ? String(f.total) : "",
    item: f.item ?? "",
    qty: f.qty != null ? String(f.qty) : "",
    party: f.party ?? "",
    unit: f.unit,
    unitPrice: f.unitPrice,
  };
}

function fromEntry(e: Entry): Fields {
  return {
    type: e.type,
    total: String(e.total),
    item: e.item ?? "",
    qty: e.qty != null ? String(e.qty) : "",
    party: e.party ?? "",
    unit: e.unit,
    unitPrice: e.unitPrice,
  };
}

const isCredit = (type: EntryType | null) => type === "credit_given" || type === "credit_received";
/** One crore: above this a figure is almost surely a mishearing, so Save stays off. */
const MAX_AMOUNT = 10_000_000;
const numericInput = (text: string) => text
  .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit >= "۰" ? 0x06f0 : 0x0660)))
  .replace(/٫/g, ".").replace(/٬/g, ",");
const toNumber = (s: string) => {
  const n = Number(s.replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n > 0 && n <= MAX_AMOUNT ? n : null;
};

/**
 * One sheet for three jobs: confirm what was heard, type an entry, or edit a saved one.
 * Never guesses money: Save stays off until there is a type and an amount.
 */
const COMMAND_KINDS = new Set(["set_price", "adjust_stock", "query"]);
const isShopCommand = (text: string) => COMMAND_KINDS.has(parsePosIntent(text).kind);

export function EntrySheet({
  mode,
  lang,
  parse,
  entry,
  prefill,
  source,
  onSave,
  onDelete,
  onAgain,
  saveError,
  products,
  onCommand,
  onClose,
}: {
  mode: EntrySheetMode;
  lang: Lang;
  parse?: ParseResult;
  entry?: Entry;
  prefill?: Partial<Fields>;
  source: NewEntry["source"];
  onSave: (input: NewEntry) => void | Promise<void>;
  onDelete?: () => void;
  onAgain?: () => void;
  /** Store refused the save (e.g. more sold than in stock); shown on the card. */
  saveError?: string | null;
  products?: Product[] | null;
  /** Type mode: send text that is not a ledger entry to the shop-command layer. */
  onCommand?: (text: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(parse?.heardText ?? "");
  const [fields, setFields] = useState<Fields>(() =>
    entry ? fromEntry(entry) : parse ? fromParse(parse) : { ...EMPTY, ...prefill },
  );
  const [missing, setMissing] = useState<string[]>(parse?.missing ?? []);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const amountRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  // Put the cursor where the user is needed: the text box, or the amount if it is missing.
  useEffect(() => {
    if (mode === "type" && !prefill) textRef.current?.focus();
    else if (mode === "confirm" && !fields.total) amountRef.current?.focus();
    // Only on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onType = (value: string) => {
    setText(value);
    if (!value.trim()) {
      setFields({ ...EMPTY, ...prefill });
      setMissing([]);
      return;
    }
    // Questions and negations must not inherit a prefilled repayment type.
    if (!isLedgerStatement(value) || (onCommand && isShopCommand(value))) {
      setFields({ ...EMPTY });
      setMissing([]);
      return;
    }
    const p = parseWithCatalog(value, products);
    setFields({ ...fromParse(p), ...(prefill ?? {}), ...pickFilled(fromParse(p)) });
    setMissing(p.missing);
  };

  const set = (patch: Partial<Fields>) => setFields((f) => ({ ...f, ...patch }));
  const total = toNumber(fields.total);
  const qty = toNumber(fields.qty);
  const effectiveSource = entry?.source ?? source;
  const realEntry = effectiveSource !== "sample";
  const product = products && fields.item.trim() ? matchItem(fields.item, products) : null;
  const originalProduct = products && entry?.item ? matchItem(entry.item, products) : null;
  const sameOriginalItem = !!entry?.item && normalizeLedgerItem(originalProduct?.item ?? entry.item) ===
    normalizeLedgerItem(product?.item ?? fields.item);
  // A saved sale keeps the cost known at that time, including an explicitly unknown cost.
  const unitCost = entry?.type === "sale" && sameOriginalItem
    ? (entry as Entry & SaleCostSnapshot).costBasis
    : product?.cost;
  const margin = fields.type === "sale" && realEntry && qty !== null && total !== null
    ? saleMargin(unitCost, qty, total) : null;
  const formatNumber = (value: number) => value.toLocaleString("en-PK", { maximumFractionDigits: 2 });
  const stockLine =
    realEntry && product && product.stockKnown !== false && (fields.type === "sale" || fields.type === "purchase")
      ? (() => {
          const originalQty = entry && sameOriginalItem && entry.source !== "sample" ? entry.qty ?? 0 : 0;
          const oldChange = entry?.type === "sale" ? -originalQty : entry?.type === "purchase" ? originalQty : 0;
          const change = fields.type === "sale" ? -(qty ?? 0) : (qty ?? 0);
          const after = qty === null ? null : product.stock - oldChange + change;
          return { name: product.item, now: product.stock, after, short: after != null && after < -1e-9 };
        })()
      : null;
  const canSave = fields.type !== null && total !== null && Number.isSafeInteger(total) &&
    (!isCredit(fields.type) || fields.party.trim().length > 0) && !stockLine?.short;

  const save = async () => {
    if (savingRef.current || !canSave || fields.type === null || total === null) return;
    savingRef.current = true;
    setSaving(true);
    const unitPrice = qty ? total / qty : null;
    try { await onSave({
      type: fields.type,
      total,
      item: realEntry && product && (fields.type === "sale" || fields.type === "purchase")
        ? product.item : fields.item.trim() || null,
      qty,
      unit: fields.unit,
      unitPrice,
      party: fields.party.trim() || null,
      heardText: entry?.heardText ?? text.trim(),
      source: entry?.source ?? source,
    }); } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const title = mode === "edit" ? t("editEntry", lang) : mode === "confirm" ? t("checkThis", lang) : t("typeInstead", lang);
  const label = (key: StringKey, missingKey: StringKey, field: string) =>
    missing.includes(field) && !fieldValue(fields, field) ? t(missingKey, lang) : t(key, lang);
  const heardLang = /[؀-ۿ]/.test(text) ? "ur" : "en";

  return (
    <Sheet title={title} lang={lang} onClose={onClose}>
      <form
        className="flex flex-col gap-4 pt-1"
        onSubmit={(e) => {
          e.preventDefault();
            void save();
        }}
      >
        {mode === "type" ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-text`} className="text-sm font-medium text-muted">
              {t("typeHere", lang)}
            </label>
            <textarea
              id={`${id}-text`}
              ref={textRef}
              rows={2}
              maxLength={MAX_TEXT_LENGTH}
              value={text}
              onChange={(e) => onType(e.target.value)}
              placeholder={t("typeExample", lang)}
              className="min-h-14 resize-none rounded-2xl border border-line bg-ground px-4 py-3 text-base outline-none focus:border-stamp"
              dir="auto"
            />
          </div>
        ) : (
          text && (
            <p className="rounded-2xl bg-ground px-4 py-3 text-base">
              <span className="text-sm font-medium text-muted">{t("heard", lang)} </span>
              <span lang={heardLang} dir="auto">
                {text}
              </span>
            </p>
          )
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium text-muted">{t("whatHappened", lang)}</legend>
          <div className="flex flex-wrap gap-2">
            {ENTRY_TYPES.map((type) => {
              const on = fields.type === type;
              return (
                <label
                  key={type}
                  className={`flex min-h-12 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-stamp ${
                    on ? "border-stamp bg-stamp text-white" : "border-line text-ink active:bg-ground"
                  }`}
                >
                  <input
                    type="radio"
                    name={`${id}-type`}
                    value={type}
                    checked={on}
                    onChange={() => set({ type })}
                    className="sr-only"
                  />
                  {t(type, lang)}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-total`} className="text-sm font-medium text-muted">
            {label("amount", "missingAmount", "total")}
          </label>
          <input
            id={`${id}-total`}
            ref={amountRef}
            inputMode="numeric"
            autoComplete="off"
            value={fields.total}
            onChange={(e) => set({ total: numericInput(e.target.value), unitPrice: null })}
            className="tabular h-14 rounded-2xl border border-line px-4 text-2xl font-extrabold outline-none focus:border-stamp"
            dir="ltr"
            lang="en"
          />
          {fields.total && (total === null || !Number.isSafeInteger(total)) && (
            <p className="text-sm font-medium text-out" role="alert">
              {t("amountTooBig", lang)}
            </p>
          )}
        </div>

        {isCredit(fields.type) && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-party`} className="text-sm font-medium text-muted">
              {label("person", "missingPerson", "party")}
            </label>
            <input
              id={`${id}-party`}
              autoComplete="off"
              value={fields.party}
              onChange={(e) => set({ party: e.target.value })}
              className="h-12 rounded-2xl border border-line px-4 text-base outline-none focus:border-stamp"
              dir="auto"
            />
          </div>
        )}

        <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={`${id}-item`} className="text-sm font-medium text-muted">
              {label("item", "missingItem", "item")}
            </label>
            <input
              id={`${id}-item`}
              autoComplete="off"
              value={fields.item}
              onChange={(e) => set({ item: e.target.value })}
              className="h-12 min-w-0 rounded-2xl border border-line px-4 text-base outline-none focus:border-stamp"
              dir="auto"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <label htmlFor={`${id}-qty`} className="text-sm font-medium text-muted">
              {t("qty", lang)}
            </label>
            <input
              id={`${id}-qty`}
              inputMode="decimal"
              autoComplete="off"
              value={fields.qty}
              onChange={(e) => set({ qty: numericInput(e.target.value), unitPrice: null })}
              className="tabular h-12 min-w-0 rounded-2xl border border-line px-4 text-base outline-none focus:border-stamp"
              dir="ltr"
              lang="en"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          {qty !== null && qty > 1 && total !== null && (fields.type === "sale" || fields.type === "purchase") && (
            <p className="rounded-xl bg-surface px-3 py-2 text-sm tabular-nums text-muted" role="status">
              {qty} × Rs {(total / qty).toLocaleString("en-PK", { maximumFractionDigits: 2 })} = Rs {total.toLocaleString("en-PK")}
            </p>
          )}
          {margin && (
            <div className="rounded-2xl border border-line bg-ground px-4 py-3 text-sm" aria-live="polite">
              {margin.profit === null || margin.costTotal === null ? (
                <p className="text-muted">{t("saleCostUnknown", lang)}</p>
              ) : (
                <>
                  <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2">
                    <dt className="text-muted">{t("saleCostTotal", lang)}</dt>
                    <dd className="tabular text-end" dir="ltr">{t("currencyRs", lang)} {formatNumber(margin.costTotal)}</dd>
                    <dt className="font-semibold">{t(margin.belowCost ? "saleLoss" : "saleGrossProfit", lang)}</dt>
                    <dd className={`tabular text-end font-bold ${margin.belowCost ? "text-out" : "text-ink"}`} dir="ltr">
                      {t("currencyRs", lang)} {formatNumber(margin.profit)}
                    </dd>
                    {margin.markupPercent !== null && (
                      <>
                        <dt className="text-muted">{t("markupOnCost", lang)}</dt>
                        <dd className="tabular text-end" dir="ltr">{formatNumber(margin.markupPercent)}%</dd>
                      </>
                    )}
                    {margin.marginPercent !== null && (
                      <>
                        <dt className="text-muted">{t("marginOnSales", lang)}</dt>
                        <dd className="tabular text-end" dir="ltr">{formatNumber(margin.marginPercent)}%</dd>
                      </>
                    )}
                  </dl>
                  {margin.belowCost && (
                    <p className="mt-3 border-t border-line pt-3 font-semibold text-out" role="alert">
                      {t("saleBelowCost", lang)}
                    </p>
                  )}
                </>
              )}
            </div>
          )}
          {stockLine && (
            <p className={`rounded-xl px-3 py-2 text-sm ${stockLine.short ? "border border-out bg-surface font-semibold text-out" : "bg-surface text-muted"}`} role="status">
              <span className="font-semibold capitalize">{stockLine.name}</span> · {t("inStock", lang)} {stockLine.now}
              {stockLine.after != null && ` → ${t("afterSale", lang)} ${stockLine.after}`}
              {stockLine.short && ` · ${t("notEnoughStock", lang)}`}
            </p>
          )}
          {saveError !== null && saveError !== undefined && (
            <p className="text-sm font-medium text-out" role="alert" lang={lang}>
              {t("saveFailed", lang)}
              {lang === "en" && saveError ? ` ${saveError}` : ""}
            </p>
          )}
          {onCommand && text.trim() && (isShopCommand(text) || !fields.type || !fields.total) && (
            <button
              type="button"
              onClick={() => onCommand(text.trim())}
              className="h-14 rounded-full bg-stamp text-lg font-bold text-white active:bg-stamp-deep"
            >
              {t("sendCommand", lang)}
            </button>
          )}
          <button
            type="submit"
            disabled={!canSave || saving}
            className="h-14 rounded-full bg-stamp text-lg font-bold text-white active:bg-stamp-deep disabled:bg-line disabled:text-muted"
          >
            {saving ? t("saving", lang) : mode === "edit" ? t("saveChanges", lang) : t("confirm", lang)}
          </button>
          {mode === "confirm" && onAgain && (
            <button type="button" onClick={onAgain} className="h-12 rounded-full border border-line text-base font-semibold active:bg-ground">
              {t("retry", lang)}
            </button>
          )}
          {mode === "edit" && onDelete && (
            <button type="button" onClick={onDelete} className="h-12 rounded-full border border-line text-base font-semibold text-out active:bg-ground">
              {t("deleteEntry", lang)}
            </button>
          )}
        </div>
      </form>
    </Sheet>
  );
}

function fieldValue(f: Fields, field: string): string | null {
  if (field === "total") return f.total;
  if (field === "item") return f.item;
  if (field === "party") return f.party;
  if (field === "qty") return f.qty;
  return f.type;
}

/** Only the fields the parser actually filled, so a prefill (e.g. a person) is not wiped by nulls. */
function pickFilled(f: Fields): Partial<Fields> {
  const out: Partial<Fields> = {};
  if (f.type) out.type = f.type;
  if (f.total) out.total = f.total;
  if (f.item) out.item = f.item;
  if (f.qty) out.qty = f.qty;
  if (f.party) out.party = f.party;
  return out;
}
