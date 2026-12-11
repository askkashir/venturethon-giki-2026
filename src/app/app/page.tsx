"use client";
import { useEffect, useMemo, useState } from "react";
import { t } from "@/content/strings";
import { TopBar } from "@/components/app/TopBar";
import { Totals } from "@/components/app/Totals";
import { EntryRow } from "@/components/app/EntryRow";
import { SpeakDock } from "@/components/app/SpeakDock";
import { useLang } from "@/hooks/useLang";
import { useOnline } from "@/hooks/useOnline";
import { useTodayEntries } from "@/hooks/useTodayEntries";
import { summarizeDay } from "@/lib/ledger";

/** An entry counts as "just saved" (and gets the stamp) for this long. */
const STAMP_MS = 6000;

export default function TodayScreen() {
  const { lang, toggle } = useLang();
  const online = useOnline();
  const entries = useTodayEntries();
  const summary = useMemo(() => summarizeDay(entries ?? []), [entries]);

  // Re-render once a second while a stamp is showing, so it disappears on time.
  const [now, setNow] = useState(() => Date.now());
  const newest = entries?.[0]?.createdAt ?? 0;
  useEffect(() => {
    setNow(Date.now());
    if (Date.now() - newest > STAMP_MS) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [newest]);

  const dateLabel = new Date().toLocaleDateString(lang === "ur" ? "ur-PK" : "en-PK", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return (
    <main className="mx-auto flex h-dvh w-full max-w-md flex-col">
      <TopBar lang={lang} online={online} onToggleLang={toggle} />
      <Totals summary={summary} lang={lang} />

      <section className="mx-3 mt-3 flex min-h-0 flex-1 flex-col rounded-t-2xl bg-surface px-4">
        <h1 className="flex items-baseline justify-between pt-3 pb-1 text-sm font-medium text-muted" lang={lang}>
          <span>
            {t("today", lang)}, {dateLabel}
          </span>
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
              <EntryRow key={e.id} entry={e} lang={lang} justSaved={now - e.createdAt < STAMP_MS} />
            ))}
          </ul>
        )}
      </section>

      <div className="mx-3">
        <SpeakDock lang={lang} onTypeInstead={() => {}} onTrySample={() => {}} />
      </div>
    </main>
  );
}
