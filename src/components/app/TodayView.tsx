"use client";
import { t, rupees, type Lang } from "@/content/strings";
import type { DaySummary, Entry } from "@/lib/types";
import { EntryRow } from "./EntryRow";
import { Totals } from "./Totals";

/** Stamp shows on an entry saved within this many ms. */
export const STAMP_MS = 6000;

export function TodayView({
  lang,
  entries,
  summary,
  now,
  onSelect,
}: {
  lang: Lang;
  entries: Entry[] | null;
  summary: DaySummary;
  now: number;
  onSelect: (e: Entry) => void;
}) {
  const dateLabel = new Date().toLocaleDateString(lang === "ur" ? "ur-PK" : "en-PK", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return (
    <>
      <Totals summary={summary} lang={lang} />
      <section className="mx-3 mt-3 flex min-h-0 flex-1 flex-col rounded-t-2xl bg-surface px-4">
        <h1 className="flex flex-wrap items-baseline justify-between gap-x-3 pt-3 pb-1 text-sm font-medium text-muted" lang={lang}>
          <span>
            {t("today", lang)}, {dateLabel}
          </span>
          {summary.creditGiven > 0 && (
            <span className="text-credit">
              {t("creditGivenToday", lang)}{" "}
              <span className="tabular font-bold" lang="en" dir="ltr">
                {rupees(summary.creditGiven, "en")}
              </span>
            </span>
          )}
        </h1>
        {entries === null ? null : entries.length === 0 ? (
          <div className="flex flex-1 flex-col justify-center gap-1 pb-6">
            <p className="text-lg font-semibold" lang={lang}>
              {t("noEntriesYet", lang)}
            </p>
            <p className="text-sm text-muted" lang={lang}>
              {t("firstHint", lang)}
            </p>
          </div>
        ) : (
          <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2">
            {entries.map((e) => (
              <EntryRow key={e.id} entry={e} lang={lang} justSaved={now - e.createdAt < STAMP_MS} onSelect={onSelect} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
