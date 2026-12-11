"use client";
import { useEffect, useState } from "react";
import { t, rupees, type Lang, type StringKey } from "@/content/strings";
import { getDeviceStats } from "@/lib/device-meter";
import type { CreditBalance, DeviceStats, ModelLoadState, WeekReport } from "@/lib/types";

const fmt = (n: number) => n.toLocaleString("en-PK");

function Panel({ title, lang, children }: { title: string; lang: Lang; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-surface px-4 py-3.5">
      <h2 className="pb-2 text-sm font-medium text-muted" lang={lang}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Seven days as paired bars: money in (green) and out (red), scaled to the biggest day. */
function WeekBars({ report, lang }: { report: WeekReport; lang: Lang }) {
  const max = Math.max(1, ...report.days.flatMap((d) => [d.moneyIn, d.moneyOut]));
  return (
    <div className="grid grid-cols-7 items-end gap-1.5" dir="ltr">
      {report.days.map((d) => {
        const date = new Date(`${d.date}T12:00:00`);
        const name = date.toLocaleDateString(lang === "ur" ? "ur-PK" : "en-PK", { weekday: "short" });
        return (
          <div
            key={d.date}
            className="flex flex-col items-center gap-1"
            role="img"
            aria-label={`${name}: ${t("moneyIn", lang)} ${fmt(d.moneyIn)}, ${t("moneyOut", lang)} ${fmt(d.moneyOut)}`}
          >
            <div className="flex h-24 w-full items-end justify-center gap-0.5">
              <span className="w-2.5 rounded-t bg-in" style={{ height: `${(d.moneyIn / max) * 100}%` }} />
              <span className="w-2.5 rounded-t bg-out" style={{ height: `${(d.moneyOut / max) * 100}%` }} />
            </div>
            <span className="text-xs font-medium text-muted" lang={lang}>
              {name}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Stat({ label, value, tone, lang }: { label: StringKey; value: string; tone: string; lang: Lang }) {
  return (
    <div className="py-1">
      <p className="text-sm font-medium text-muted" lang={lang}>
        {t(label, lang)}
      </p>
      <p className={`tabular text-xl font-extrabold tracking-tight ${tone}`} lang="en" dir="ltr">
        {value}
      </p>
    </div>
  );
}

function Meter({ label, value, lang }: { label: StringKey; value: string | null; lang: Lang }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-line py-2.5 first:border-t-0">
      <dt className="text-sm text-muted" lang={lang}>
        {t(label, lang)}
      </dt>
      <dd className={`tabular text-sm font-semibold ${value ? "" : "text-muted"}`} lang={value ? "en" : lang} dir="auto">
        {value ?? t("notMeasured", lang)}
      </dd>
    </div>
  );
}

export function ReportView({
  lang,
  report,
  model,
  onPaidBack,
  onClear,
}: {
  lang: Lang;
  report: WeekReport | null;
  model: ModelLoadState;
  onPaidBack: (c: CreditBalance) => void;
  onClear: () => void;
}) {
  const [stats, setStats] = useState<DeviceStats | null>(null);
  useEffect(() => {
    const read = () => setStats(getDeviceStats());
    read();
    const id = setInterval(read, 3000);
    return () => clearInterval(id);
  }, [model]);

  if (!report) return null;
  const total = report.total;

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 pb-6">
      <Panel title={t("last7Days", lang)} lang={lang}>
        <div className="grid grid-cols-2 gap-x-4 pb-3">
          <Stat label="moneyIn" value={fmt(total.moneyIn)} tone="text-in" lang={lang} />
          <Stat label="moneyOut" value={fmt(total.moneyOut)} tone="text-out" lang={lang} />
          <Stat label="left" value={fmt(total.left)} tone="text-ink" lang={lang} />
          <Stat label="profit" value={total.profit === null ? "—" : fmt(total.profit)} tone="text-ink" lang={lang} />
        </div>
        {total.profit === null && (
          <p className="pb-3 text-sm text-muted" lang={lang}>
            {t("profitUnknown", lang)}
          </p>
        )}
        <WeekBars report={report} lang={lang} />
        <p className="flex gap-4 pt-2 text-xs text-muted" lang={lang}>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-in" aria-hidden="true" />
            {t("moneyIn", lang)}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-out" aria-hidden="true" />
            {t("moneyOut", lang)}
          </span>
        </p>
      </Panel>

      <Panel title={t("whoOwes", lang)} lang={lang}>
        {report.credit.length === 0 ? (
          <p className="pb-1 text-base text-muted" lang={lang}>
            {t("noCredit", lang)}
          </p>
        ) : (
          <ul>
            {report.credit.map((c) => (
              <li key={c.party} className="flex items-center gap-3 border-t border-line py-2 first:border-t-0">
                <span className="min-w-0 flex-1 truncate text-base font-semibold" dir="auto">
                  {c.party}
                </span>
                <span className="tabular text-lg font-extrabold text-credit" lang="en" dir="ltr">
                  {rupees(c.owed, "en")}
                </span>
                <button
                  type="button"
                  onClick={() => onPaidBack(c)}
                  className="min-h-12 shrink-0 rounded-full border border-line px-3.5 text-sm font-semibold active:bg-ground"
                  lang={lang}
                >
                  {t("paidBack", lang)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={t("topItems", lang)} lang={lang}>
        {report.topItems.length === 0 ? (
          <p className="pb-1 text-base text-muted" lang={lang}>
            {t("noSales", lang)}
          </p>
        ) : (
          <ol>
            {report.topItems.map((it) => (
              <li key={it.item} className="flex items-baseline gap-3 border-t border-line py-2.5 first:border-t-0">
                <span className="min-w-0 flex-1 truncate text-base font-semibold" dir="auto">
                  {it.item}
                </span>
                <span className="tabular text-sm text-muted" lang={lang}>
                  <span lang="en">{fmt(it.qtySold)}</span> {t("sold", lang)}
                </span>
                <span className="tabular w-24 text-end text-base font-extrabold text-in" lang="en" dir="ltr">
                  {fmt(it.revenue)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </Panel>

      <Panel title={t("deviceMeter", lang)} lang={lang}>
        <dl>
          <Meter label="voiceModel" value={stats?.modelName ?? null} lang={lang} />
          <Meter label="modelSize" value={stats?.modelMB != null ? `${stats.modelMB} MB` : null} lang={lang} />
          <Meter label="memory" value={stats?.heapMB != null ? `${stats.heapMB} MB` : null} lang={lang} />
          <Meter label="speed" value={stats?.lastTranscribeMs != null ? `${(stats.lastTranscribeMs / 1000).toFixed(1)} s` : null} lang={lang} />
          <Meter
            label="offlineSaved"
            value={stats ? (stats.offlineReady ? t("yes", lang) : t("offlineNotYet", lang)) : null}
            lang={lang}
          />
        </dl>
      </Panel>

      <button
        type="button"
        onClick={onClear}
        className="mt-1 min-h-12 rounded-full border border-line bg-surface text-base font-semibold text-out active:bg-ground"
        lang={lang}
      >
        {t("clearMyData", lang)}
      </button>
    </div>
  );
}
