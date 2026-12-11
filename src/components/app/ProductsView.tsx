"use client";
import { t, type Lang } from "@/content/strings";
import { DEMO_PRODUCTS } from "@/lib/catalog-match";
import type { Product } from "@/lib/store";

/** The shop's stock list: one row per product, name, price and what is left on the shelf. */
export function ProductsView({ lang, products, onAddDemo }: { lang: Lang; products: Product[] | null; onAddDemo: () => void }) {
  const list = [...(products ?? [])].sort((a, b) => a.item.localeCompare(b.item));
  return (
    <section className="mx-3 mt-3 flex min-h-0 flex-1 flex-col" aria-label={t("tabProducts", lang)}>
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
              <li key={p.id} className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold capitalize" dir="auto">{p.item}</p>
                  <p className="text-sm text-muted">{p.price != null ? `Rs ${p.price.toLocaleString("en-PK")} ${t("each", lang)}` : "—"}</p>
                </div>
                <div className="text-end">
                  <p className={`text-xl font-bold tabular-nums ${low ? "text-out" : ""}`}>{p.stockKnown === false ? "—" : p.stock}</p>
                  <p className="text-xs text-muted">{t("inStock", lang)}</p>
                </div>
              </li>
            );
          })}
        </ul>
        </>
      )}
    </section>
  );
}
