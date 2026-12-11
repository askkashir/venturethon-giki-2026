"use client";
import { t, type Lang } from "@/content/strings";
import { SAMPLES } from "@/lib/samples";
import type { Sample } from "@/lib/types";
import { Sheet } from "./Sheet";

/** Demo sentences a judge can try without speaking Urdu. */
export function SampleSheet({
  lang,
  onPick,
  onDemoWeek,
  onClose,
}: {
  lang: Lang;
  onPick: (s: Sample) => void;
  onDemoWeek: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet title={t("chooseSample", lang)} lang={lang} onClose={onClose}>
      <p className="pb-3 text-sm text-muted">{t("sampleNote", lang)}</p>
      <ul className="flex flex-col gap-2">
        {SAMPLES.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onPick(s)}
              className="flex min-h-16 w-full flex-col items-start justify-center rounded-2xl border border-line px-4 py-2.5 text-start active:bg-ground"
            >
              <span className="text-base font-semibold" lang="en">
                {s.label}
              </span>
              <span className="text-sm text-muted" lang="ur" dir="rtl">
                {s.expectedText}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onDemoWeek}
        className="mt-3 flex min-h-16 w-full flex-col items-start justify-center rounded-2xl bg-stamp-wash px-4 py-2.5 text-start text-stamp active:opacity-80"
        lang={lang}
      >
        <span className="text-base font-semibold">{t("demoWeek", lang)}</span>
        <span className="text-sm">{t("demoWeekNote", lang)}</span>
      </button>
    </Sheet>
  );
}
