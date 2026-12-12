import { t, type Lang } from "@/content/strings";
import type { Entry } from "@/lib/types";

const URDU_SCRIPT = /[؀-ۿ]/;

const SIGN: Record<Entry["type"], { sign: string; tone: string }> = {
  sale: { sign: "+", tone: "text-in" },
  credit_received: { sign: "+", tone: "text-in" },
  purchase: { sign: "−", tone: "text-out" },
  expense: { sign: "−", tone: "text-out" },
  credit_given: { sign: "", tone: "text-credit" },
};

function title(e: Entry, lang: Lang) {
  if ((e.type === "credit_given" || e.type === "credit_received") && e.party) {
    return <><bdi dir="auto" lang={URDU_SCRIPT.test(e.party) ? "ur" : "en"}>{e.party}</bdi>{" "}{t(e.type === "credit_given" ? "owesYou" : "paidYouBack", lang)}</>;
  }
  const qty = e.qty ? `${e.qty}${e.unit ? ` ${e.unit}` : ""} ` : "";
  return `${t(e.type, lang)} ${qty}${e.item ?? ""}`.trim();
}

export function EntryRow({
  entry,
  lang,
  justSaved = false,
  onSelect,
}: {
  entry: Entry;
  lang: Lang;
  justSaved?: boolean;
  onSelect?: (e: Entry) => void;
}) {
  const { sign, tone } = SIGN[entry.type];
  const time = new Date(entry.createdAt).toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit" });
  const heardLang = URDU_SCRIPT.test(entry.heardText) ? "ur" : "en";
  return (
    <li className="relative border-t border-line first:border-t-0">
      <button
        type="button"
        onClick={() => onSelect?.(entry)}
        disabled={!onSelect}
        className="flex min-h-16 w-full items-center gap-3 py-3 text-start active:bg-ground disabled:active:bg-transparent"
      >
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold" lang={lang} dir={lang === "ur" ? "rtl" : "ltr"}>
          {title(entry, lang)}
          {entry.source === "sample" && (
            <span className="ms-2 rounded bg-ground px-1.5 py-0.5 align-middle text-xs font-medium text-muted" lang={lang}>
              {t("demoLabel", lang)}
            </span>
          )}
        </p>
        <p className="truncate text-sm text-muted">
          <span className="tabular" lang="en" dir="ltr">
            {time}
          </span>
          {" · "}
          <bdi lang={heardLang} dir="auto">“{entry.heardText}”</bdi>
        </p>
      </div>
      {justSaved && (
        <span
          className="stamp pointer-events-none absolute end-24 top-2 rounded border-2 border-stamp px-1.5 text-xs font-extrabold uppercase tracking-wide text-stamp"
          lang={lang}
        >
          {t("saved", lang)}
        </span>
      )}
      <p className={`tabular shrink-0 text-lg font-extrabold ${tone}`} lang="en" dir="ltr">
        {sign}
        {entry.total.toLocaleString("en-PK")}
      </p>
      </button>
    </li>
  );
}
