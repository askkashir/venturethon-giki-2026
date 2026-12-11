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

function title(e: Entry, lang: Lang): string {
  if (e.type === "credit_given" && e.party) return `${e.party} ${t("owesYou", lang)}`;
  if (e.type === "credit_received" && e.party) return `${e.party} ${t("paidBack", lang)}`;
  const qty = e.qty ? `${e.qty}${e.unit ? ` ${e.unit}` : ""} ` : "";
  return `${t(e.type, lang)} ${qty}${e.item ?? ""}`.trim();
}

export function EntryRow({ entry, lang, justSaved }: { entry: Entry; lang: Lang; justSaved: boolean }) {
  const { sign, tone } = SIGN[entry.type];
  const time = new Date(entry.createdAt).toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit" });
  const heardLang = URDU_SCRIPT.test(entry.heardText) ? "ur" : "en";
  return (
    <li className="relative flex items-center gap-3 border-t border-line py-3 first:border-t-0">
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold" lang={lang}>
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
          <span lang={heardLang}>“{entry.heardText}”</span>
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
    </li>
  );
}
