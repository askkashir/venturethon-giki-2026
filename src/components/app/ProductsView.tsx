"use client";
import { useId, useState } from "react";
import { t, type Lang } from "@/content/strings";
import { Sheet } from "@/components/app/Sheet";
import { adjustStock, setProductCost, setProductPrice, setProductStock } from "@/lib/store";
import { DEMO_PRODUCTS } from "@/lib/catalog-match";
import type { Product } from "@/lib/store";

/** The shop's stock list: one row per product, name, price and what is left on the shelf. */
export function ProductsView({ lang, products, onAddDemo }: { lang: Lang; products: Product[] | null; onAddDemo: () => void }) {
  const list = [...(products ?? [])].sort((a, b) => a.item.localeCompare(b.item));
  // undefined = closed, null = new product, Product = editing that one
  const [editing, setEditing] = useState<Product | null | undefined>(undefined);
  return (
    <section className="mx-3 mt-3 flex min-h-0 flex-1 flex-col" aria-label={t("tabProducts", lang)}>
      <button type="button" onClick={() => setEditing(null)} className="mb-2 min-h-12 rounded-full bg-stamp px-5 font-semibold text-white active:opacity-90">
        + {t("addProduct", lang)}
      </button>
      {editing !== undefined && <ProductSheet lang={lang} product={editing} onClose={() => setEditing(undefined)} />}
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

const digits = (v: string) => v.replace(/[^\d]/g, "");

/** Add or edit one product: English name, selling price, cost price, stock, and a restock quantity. */
function ProductSheet({ lang, product, onClose }: { lang: Lang; product: Product | null; onClose: () => void }) {
  const id = useId();
  const [name, setName] = useState(product?.item ?? "");
  const [price, setPrice] = useState(product?.price != null ? String(product.price) : "");
  const [cost, setCost] = useState(product?.cost != null ? String(product.cost) : "");
  const [stock, setStock] = useState(product && product.stockKnown !== false ? String(product.stock) : "");
  const [more, setMore] = useState("");
  const [error, setError] = useState<string | null>(null);
  const cleanName = name.trim().replace(/\s+/g, " ").toLowerCase();
  const urdu = /[\u0600-\u06FF]/.test(cleanName);
  const canSave = cleanName.length > 0 && !urdu && price !== "";

  const save = async () => {
    try {
      await setProductPrice(cleanName, Number(price));
      if (cost !== "") await setProductCost(cleanName, Number(cost));
      if (stock !== "" && (!product || Number(stock) !== product.stock || product.stockKnown === false)) {
        await setProductStock(cleanName, Number(stock));
      }
      if (more !== "" && Number(more) > 0) await adjustStock(cleanName, Number(more));
      onClose();
    } catch {
      setError(t("saveFailed", lang));
    }
  };

  const field = (key: string, label: string, value: string, set: (v: string) => void, extra?: string) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`${id}-${key}`} className="text-sm font-semibold">{label}</label>
      <input
        id={`${id}-${key}`}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => set(digits(e.target.value))}
        className="min-h-12 rounded-xl border border-line bg-ground px-3 text-lg tabular-nums"
      />
      {extra && <p className="text-xs text-muted">{extra}</p>}
    </div>
  );

  return (
    <Sheet title={product ? t("editProduct", lang) : t("addProduct", lang)} lang={lang} onClose={onClose}>
      <div className="flex flex-col gap-3 pt-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-name`} className="text-sm font-semibold">{t("productName", lang)}</label>
          <input
            id={`${id}-name`}
            value={name}
            readOnly={product !== null}
            autoComplete="off"
            autoCapitalize="none"
            dir="ltr"
            onChange={(e) => setName(e.target.value)}
            className="min-h-12 rounded-xl border border-line bg-ground px-3 text-lg read-only:text-muted"
          />
          {urdu && <p className="text-xs font-medium text-out" role="alert">{t("nameEnglishOnly", lang)}</p>}
        </div>
        {field("price", t("sellPrice", lang), price, setPrice)}
        {field("cost", t("costPrice", lang), cost, setCost)}
        {field("stock", t("stockNow", lang), stock, setStock)}
        {product && field("more", t("restock", lang), more, setMore)}
        {error && <p className="text-sm font-medium text-out" role="alert">{error}</p>}
        <button
          type="button"
          disabled={!canSave}
          onClick={save}
          className="min-h-12 rounded-full bg-stamp px-6 font-semibold text-white disabled:opacity-40 active:opacity-90"
        >
          {t("saveChanges", lang)}
        </button>
      </div>
    </Sheet>
  );
}
