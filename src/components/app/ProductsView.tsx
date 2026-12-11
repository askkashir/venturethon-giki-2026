"use client";
import { useEffect, useId, useState } from "react";
import { t, type Lang } from "@/content/strings";
import { Sheet } from "@/components/app/Sheet";
import { saveProduct } from "@/lib/store";
import { MAX_AMOUNT, priceFromMarkup } from "@/lib/costing";
import { PricingSettings } from "@/components/app/PricingSettings";
import { DEMO_PRODUCTS } from "@/lib/catalog-match";
import type { Product } from "@/lib/store";

/** The shop's stock list: one row per product, name, price and what is left on the shelf. */
export function ProductsView({ lang, products, onAddDemo }: { lang: Lang; products: Product[] | null; onAddDemo: () => void }) {
  const list = [...(products ?? [])].sort((a, b) => a.item.localeCompare(b.item));
  // undefined = closed, null = new product, Product = editing that one
  const [editing, setEditing] = useState<Product | null | undefined>(undefined);
  const [markup, setMarkup] = useState<number | null>(null);
  const currentProduct = editing ? products?.find((product) => product.id === editing.id) ?? null : null;
  useEffect(() => {
    if (editing && products !== null && !products.some((product) => product.id === editing.id)) setEditing(undefined);
  }, [editing, products]);
  return (
    <section className="mx-3 mt-3 flex min-h-0 flex-1 flex-col" aria-label={t("tabProducts", lang)}>
      <PricingSettings lang={lang} onValue={setMarkup} />
      <button type="button" onClick={() => setEditing(null)} className="mb-2 min-h-12 rounded-full bg-stamp px-5 font-semibold text-white active:opacity-90">
        + {t("addProduct", lang)}
      </button>
      {editing !== undefined && (editing === null || currentProduct !== null) && <ProductSheet key={editing?.id ?? "new"} lang={lang} product={currentProduct} markup={markup} onClose={() => setEditing(undefined)} />}
      {products && list.length === 0 ? (
        <div className="m-auto flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-lg font-semibold">{t("noProducts", lang)}</p>
          <p className="max-w-64 text-sm text-muted">{t("productHint", lang)}</p>
          <button type="button" onClick={onAddDemo} className="min-h-12 rounded-full bg-stamp px-6 font-semibold text-white active:opacity-90">
            {t("addDemoProducts", lang)} ({DEMO_PRODUCTS.length})
          </button>
        </div>
      ) : (
        <>
        {list.length > 0 && !DEMO_PRODUCTS.every((d) => list.some((p) => p.item === d.item)) && (
          <button type="button" onClick={onAddDemo} className="mb-2 min-h-12 rounded-full border border-line px-4 text-sm font-semibold text-stamp active:bg-surface">
            + {t("addDemoProducts", lang)}
          </button>
        )}
        <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-3">
          {list.map((p) => {
            const low = p.stockKnown !== false && p.stock <= 5;
            return (
              <li key={p.id}>
              <button type="button" onClick={() => setEditing(p)} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-2 text-start active:opacity-80">
                <div className="min-w-0">
                  <p className="truncate font-semibold capitalize" dir="auto">{p.item}</p>
                  <p className="text-sm text-muted">
                    {p.price != null ? `Rs ${p.price.toLocaleString("en-PK")} ${t("each", lang)}` : "—"}
                    {p.cost != null && ` · ${t("costShort", lang)} ${p.cost.toLocaleString("en-PK")}`}
                  </p>
                </div>
                <div className="text-end">
                  <p className={`text-xl font-bold tabular-nums ${low ? "text-out" : ""}`}>{p.stockKnown === false ? "—" : p.stock}</p>
                  <p className="text-xs text-muted">{t("inStock", lang)}</p>
                </div>
              </button>
              </li>
            );
          })}
        </ul>
        </>
      )}
    </section>
  );
}

const numericText = (value: string) => value
  .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit >= "۰" ? 0x06f0 : 0x0660)))
  .replace(/٫/g, ".");

const displayNumber = (value: number | null | undefined) => value == null ? "" : String(value);
type Draft = Partial<Record<"price" | "cost" | "stock", string>>;

/** Untouched fields follow live data. Saving only dirty fields avoids overwriting another tab's work. */
function ProductSheet({ lang, product, markup, onClose }: { lang: Lang; product: Product | null; markup: number | null; onClose: () => void }) {
  const id = useId();
  const [name, setName] = useState(product?.item ?? "");
  const [draft, setDraft] = useState<Draft>({});
  const [more, setMore] = useState("");
  const [deliveryCost, setDeliveryCost] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const price = draft.price ?? displayNumber(product?.price);
  const cost = draft.cost ?? displayNumber(product?.cost);
  const stock = draft.stock ?? (product?.stockKnown === false ? "" : displayNumber(product?.stock));
  const cleanName = name.trim().replace(/\s+/g, " ").toLowerCase();
  const urdu = /[\u0600-\u06FF]/.test(cleanName);
  const validMoney = (text: string) => text.trim() !== "" && Number.isFinite(Number(text)) && Number(text) >= 0 && Number(text) <= MAX_AMOUNT;
  const validStock = (text: string) => text.trim() !== "" && Number.isFinite(Number(text)) && Number(text) >= 0 && Number(text) <= Number.MAX_SAFE_INTEGER;
  const restocking = more.trim() !== "" && Number(more) !== 0;
  const validDelivery = !restocking || (validStock(more) && Number(more) > 0 && validMoney(deliveryCost) && Number(more) * Number(deliveryCost) <= MAX_AMOUNT);
  const canSave = cleanName.length > 0 && !urdu && validMoney(price) && Number.isSafeInteger(Number(price)) &&
    (cost === "" || validMoney(cost)) && (stock === "" || validStock(stock)) && validDelivery;
  let suggested: number | null = null;
  if (markup !== null && validMoney(cost)) {
    try { suggested = priceFromMarkup(Number(cost), markup); } catch { /* An oversized suggestion cannot be applied. */ }
  }

  const save = async () => {
    if (busy) return;
    if (!canSave) { setError(t("invalidProduct", lang)); return; }
    setBusy(true);
    setError(null);
    try {
      const patch: Parameters<typeof saveProduct>[1] = {};
      if (!product) patch.createOnly = true;
      if (!product || (draft.price !== undefined && Number(price) !== product.price)) patch.price = Number(price);
      if (cost !== "" && (!product || (draft.cost !== undefined && Number(cost) !== product.cost))) patch.cost = Number(cost);
      if (stock !== "" && (!product || (draft.stock !== undefined && (Number(stock) !== product.stock || product.stockKnown === false)))) patch.stock = Number(stock);
      if (restocking) patch.restock = { qty: Number(more), unitCost: Number(deliveryCost) };
      if (Object.keys(patch).length > 0) await saveProduct(cleanName, patch);
      onClose();
    } catch (cause) {
      setError(t(cause instanceof Error && cause.message.includes("already exists") ? "duplicateProduct" : "saveFailed", lang));
    } finally { setBusy(false); }
  };

  const field = (key: string, label: string, value: string, set: (value: string) => void, extra?: string) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`${id}-${key}`} className="text-sm font-semibold">{label}</label>
      <input id={`${id}-${key}`} inputMode="decimal" autoComplete="off" value={value} disabled={busy}
        onChange={(event) => set(numericText(event.target.value))}
        className="min-h-12 rounded-xl border border-line bg-ground px-3 text-lg tabular-nums disabled:opacity-50" />
      {extra && <p className="text-xs text-muted">{extra}</p>}
    </div>
  );
  const setField = (key: keyof Draft) => (value: string) => setDraft((previous) => ({ ...previous, [key]: value }));

  return (
    <Sheet title={product ? t("editProduct", lang) : t("addProduct", lang)} lang={lang} onClose={() => { if (!busy) onClose(); }}>
      <div className="flex flex-col gap-3 pt-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-name`} className="text-sm font-semibold">{t("productName", lang)}</label>
          <input id={`${id}-name`} value={name} readOnly={product !== null} disabled={busy}
            autoComplete="off" autoCapitalize="none" dir="ltr" onChange={(event) => setName(event.target.value)}
            className="min-h-12 rounded-xl border border-line bg-ground px-3 text-lg read-only:text-muted" />
          {urdu && <p className="text-xs font-medium text-out" role="alert">{t("nameEnglishOnly", lang)}</p>}
        </div>
        {field("price", t("sellPrice", lang), price, setField("price"))}
        {field("cost", t("costPrice", lang), cost, setField("cost"), product ? t("costCorrectionHint", lang) : undefined)}
        {suggested !== null && (
          <div className="rounded-xl border border-line p-3">
            <p className="text-sm">{t("suggestedPrice", lang)}: <strong>Rs {suggested.toLocaleString("en-PK")}</strong> ({markup}%)</p>
            <button type="button" disabled={busy} onClick={() => setField("price")(String(suggested))}
              className="mt-1 min-h-12 w-full rounded-full border border-stamp px-3 font-semibold text-stamp disabled:opacity-40">
              {t("applySuggestedPrice", lang)}
            </button>
          </div>
        )}
        {field("stock", t("stockNow", lang), stock, setField("stock"))}
        {product && (
          <div className="flex flex-col gap-3 border-t border-line pt-3">
            {field("more", t("restock", lang), more, setMore)}
            {field("deliveryCost", t("deliveryUnitCost", lang), deliveryCost, setDeliveryCost, t("restockCostHint", lang))}
          </div>
        )}
        {!canSave && cleanName && price && <p className="text-xs text-out">{t("invalidProduct", lang)}</p>}
        {error && <p className="text-sm font-medium text-out" role="alert">{error}</p>}
        <button type="button" disabled={!canSave || busy} onClick={save}
          className="min-h-12 rounded-full bg-stamp px-6 font-semibold text-white disabled:opacity-40 active:opacity-90">
          {t(busy ? "saving" : "saveChanges", lang)}
        </button>
      </div>
    </Sheet>
  );
}
