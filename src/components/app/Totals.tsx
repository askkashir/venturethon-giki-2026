import { t, type Lang } from "@/content/strings";
import type { DaySummary } from "@/lib/types";

/** Today's money in one row: in, out, and what is left. Colour plus label, never colour alone. */
export function Totals({ summary, lang }: { summary: DaySummary; lang: Lang }) {
  const cells = [
    { key: "moneyIn" as const, value: summary.moneyIn, tone: "text-in" },
    { key: "moneyOut" as const, value: summary.moneyOut, tone: "text-out" },
    { key: "left" as const, value: summary.left, tone: "text-ink" },
  ];
  return (
    <section aria-label={t("today", lang)} className="mx-3 mt-3 grid grid-cols-3 rounded-2xl bg-surface py-3">
      {cells.map((c, i) => (
        <div key={c.key} className={`px-3 ${i > 0 ? "border-s border-line" : ""}`}>
          <p className="text-sm font-medium text-muted" lang={lang}>
            {t(c.key, lang)}
          </p>
          <p className={`tabular text-2xl font-extrabold tracking-tight ${c.tone}`} lang="en" dir="ltr">
            {c.value.toLocaleString("en-PK")}
          </p>
        </div>
      ))}
    </section>
  );
}
