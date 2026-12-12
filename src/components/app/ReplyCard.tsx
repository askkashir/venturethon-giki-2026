"use client";
import { t, type Lang } from "@/content/strings";
import type { PosReply } from "@/lib/pos";

type ShownReply = Exclude<PosReply, { kind: "entry" }>;

/**
 * The shop's answer to a spoken or typed command (price, stock, a question).
 * Sits above the dock so the mic stays usable for "haan" / "nahi" or a follow-up.
 */
export function ReplyCard({
  reply,
  lang,
  onYes,
  onNo,
  onClose,
}: {
  reply: ShownReply;
  lang: Lang;
  onYes: () => void;
  onNo: () => void;
  onClose: () => void;
}) {
  const tone = reply.kind === "error" ? "border-out text-out" : reply.kind === "saved" ? "border-in" : "border-line";
  return (
    <section
      role={reply.kind === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`mb-2 flex flex-col gap-3 rounded-3xl border bg-surface p-4 ${tone}`}
    >
      <div className="flex items-start gap-3">
        <p className="flex-1 text-lg font-semibold leading-snug text-ink" lang={lang} dir={lang === "ur" ? "rtl" : "ltr"}>
          {lang === "en" ? reply.message.en.split(/([\p{Script=Arabic}\p{M}]+(?:[ \t]+[\p{Script=Arabic}\p{M}]+)*)/u).map((part, index) =>
            /\p{Script=Arabic}/u.test(part) ? <bdi key={index} dir="rtl" lang="ur">{part}</bdi> : part,
          ) : reply.message.ur}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close", lang)}
          className="-me-2 -mt-2 flex size-12 shrink-0 items-center justify-center rounded-full text-muted active:bg-ground"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      {reply.kind === "clarification" && (
        <p className="text-sm font-medium text-muted" lang={lang}>
          {t("posAnswerHint", lang)}
        </p>
      )}
      {reply.kind === "confirmation" && (
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onYes} className="h-12 rounded-full bg-stamp text-base font-bold text-white active:bg-stamp-deep">
            {t("posYes", lang)}
          </button>
          <button type="button" onClick={onNo} className="h-12 rounded-full border border-line text-base font-semibold active:bg-ground">
            {t("cancel", lang)}
          </button>
        </div>
      )}
    </section>
  );
}
