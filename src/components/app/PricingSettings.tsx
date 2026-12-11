"use client";
import { useEffect, useId, useRef, useState } from "react";
import { t, type Lang } from "@/content/strings";
import { getDefaultMarkupPercent, setDefaultMarkupPercent, subscribe } from "@/lib/store";

const numericText = (value: string) => value
  .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit >= "۰" ? 0x06f0 : 0x0660)))
  .replace(/٫/g, ".");

export function PricingSettings({ lang, onValue }: { lang: Lang; onValue: (value: number) => void }) {
  const id = useId();
  const panel = useRef<HTMLDetailsElement>(null);
  const [saved, setSaved] = useState<number | null>(null);
  const [draft, setDraft] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [done, setDone] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let alive = true;
    let revision = 0;
    const load = () => {
      const turn = ++revision;
      getDefaultMarkupPercent().then((value) => {
        if (alive && turn === revision) {
          setSaved(value);
          onValue(value);
          setError(false);
        }
      }).catch(() => { if (alive && turn === revision) setError(true); });
    };
    load();
    const off = subscribe(load);
    return () => { alive = false; off(); };
  }, [onValue, retry]);

  const value = draft ?? (saved == null ? "" : String(saved));
  const percent = Number(value);
  const valid = value.trim() !== "" && Number.isFinite(percent) && percent >= 0 && percent <= 10_000;
  const save = async () => {
    if (busy || !valid) return;
    setBusy(true);
    setError(false);
    setDone(false);
    try {
      await setDefaultMarkupPercent(percent);
      setSaved(percent);
      onValue(percent);
      setDraft(undefined);
      setDone(true);
      if (panel.current) panel.current.open = false;
    } catch { setError(true); }
    finally { setBusy(false); }
  };

  return (
    <details ref={panel} className="mb-2 shrink-0 rounded-2xl border border-line bg-surface px-4">
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-2 font-semibold">{t("pricingSettings", lang)}{done && <span role="status" className="text-sm text-stamp">{t("saved", lang)}</span>}</summary>
      <div className="flex flex-col gap-2 pb-4">
        <label htmlFor={id} className="text-sm font-semibold">{t("defaultMarkup", lang)}</label>
        <input id={id} inputMode="decimal" value={value} disabled={busy || saved === null}
          onChange={(event) => { setDraft(numericText(event.target.value)); setDone(false); }}
          className="min-h-12 rounded-xl border border-line bg-ground px-3 text-lg tabular-nums disabled:opacity-50" />
        <p className="text-xs text-muted">{t("markupHint", lang)}</p>
        {saved === null && !error && <p role="status" className="text-sm text-muted">{t("loading", lang)}</p>}
        {error && <p role="alert" className="text-sm text-out">{t("saveFailed", lang)}</p>}
        {saved === null && error ? (
          <button type="button" onClick={() => setRetry((value) => value + 1)} className="min-h-12 rounded-full border border-line px-4 font-semibold">{t("retry", lang)}</button>
        ) : (
          <button type="button" onClick={save} disabled={busy || !valid || saved === null}
            className="min-h-12 rounded-full border border-stamp px-4 font-semibold text-stamp disabled:opacity-40">
            {t(busy ? "saving" : "saveChanges", lang)}
          </button>
        )}
      </div>
    </details>
  );
}
