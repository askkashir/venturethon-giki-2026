"use client";
import { useMemo, useState } from "react";
import { t, type Lang, type StringKey } from "@/content/strings";
import type { Entry, EntryType } from "@/lib/types";
import { EntryRow } from "./EntryRow";

type Filter = "all" | "sale" | "purchase" | "expense" | "credit";

const FILTERS: { id: Filter; key: StringKey; types: EntryType[] | null }[] = [
  { id: "all", key: "all", types: null },
  { id: "sale", key: "sale", types: ["sale"] },
  { id: "purchase", key: "purchase", types: ["purchase"] },
  { id: "expense", key: "expense", types: ["expense"] },
  { id: "credit", key: "creditFilter", types: ["credit_given", "credit_received"] },
];

const dayKey = (ms: number) => new Date(ms).toDateString();

/** Every entry on the phone, grouped by day, filterable by kind. Tap a row to fix or delete it. */
export function EntriesView({ lang, entries, onSelect }: { lang: Lang; entries: Entry[] | null; onSelect: (e: Entry) => void }) {
  const [filter, setFilter] = useState<Filter>("all");

  const days = useMemo(() => {
    const types = FILTERS.find((f) => f.id === filter)?.types;
    const list = (entries ?? []).filter((e) => !types || types.includes(e.type));
    const groups = new Map<string, Entry[]>();
    for (const e of list) {
      const k = dayKey(e.createdAt);
      groups.set(k, [...(groups.get(k) ?? []), e]);
    }
    return [...groups.entries()];
  }, [entries, filter]);

  const dayLabel = (ms: number) =>
    dayKey(ms) === dayKey(Date.now())
      ? t("today", lang)
      : new Date(ms).toLocaleDateString(lang === "ur" ? "ur-PK" : "en-PK", { weekday: "long", day: "numeric", month: "short" });

  return (
    <section className="mx-3 mt-3 flex min-h-0 flex-1 flex-col">
      <div role="radiogroup" aria-label={t("tabEntries", lang)} className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-3">
        {FILTERS.map((f) => {
          const on = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setFilter(f.id)}
              className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-semibold ${
                on ? "border-stamp bg-stamp text-white" : "border-line bg-surface text-ink active:bg-ground"
              }`}
              lang={lang}
            >
              {t(f.key, lang)}
            </button>
          );
        })}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-t-2xl bg-surface px-4 pb-4">
        {entries !== null && days.length === 0 && (
          <p className="py-10 text-center text-base text-muted" lang={lang}>
            {t("noEntries", lang)}
          </p>
        )}
        {days.map(([key, list]) => (
          <div key={key}>
            <h2 className="sticky top-0 z-[1] bg-surface pt-3 pb-1 text-sm font-medium text-muted" lang={lang}>
              {dayLabel(list[0].createdAt)}
            </h2>
            <ul>
              {list.map((e) => (
                <EntryRow key={e.id} entry={e} lang={lang} onSelect={onSelect} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
