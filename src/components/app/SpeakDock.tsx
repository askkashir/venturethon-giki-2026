import { t, type Lang } from "@/content/strings";

function MicIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </svg>
  );
}

/** The one main action (hold to speak) plus the two fallbacks. Fixed at the thumb. */
export function SpeakDock({
  lang,
  onTypeInstead,
  onTrySample,
}: {
  lang: Lang;
  onTypeInstead: () => void;
  onTrySample: () => void;
}) {
  return (
    <div className="flex flex-col gap-2.5 border-t border-line bg-surface px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        className="flex h-16 w-full items-center justify-center gap-2.5 rounded-full bg-stamp text-lg font-bold text-white active:bg-stamp-deep"
        lang={lang}
      >
        <MicIcon />
        {t("holdToSpeak", lang)}
      </button>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onTypeInstead}
          className="h-12 rounded-full border border-line text-sm font-semibold text-ink active:bg-ground"
          lang={lang}
        >
          {t("typeInstead", lang)}
        </button>
        <button
          type="button"
          onClick={onTrySample}
          className="h-12 rounded-full border border-line text-sm font-semibold text-ink active:bg-ground"
          lang={lang}
        >
          {t("trySample", lang)}
        </button>
      </div>
    </div>
  );
}
