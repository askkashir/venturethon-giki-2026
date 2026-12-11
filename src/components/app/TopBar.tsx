import { t, type Lang } from "@/content/strings";

export function TopBar({ lang, online, onToggleLang }: { lang: Lang; online: boolean; onToggleLang: () => void }) {
  return (
    <header className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
      <p className="text-lg font-bold tracking-tight" lang={lang}>
        {t("appName", lang)}
      </p>
      <div className="flex items-center gap-2">
        {!online && (
          <span className="rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-muted" lang={lang}>
            {t("noInternet", lang)}
          </span>
        )}
        <button
          type="button"
          onClick={onToggleLang}
          aria-label={t("switchLang", lang)}
          className="min-h-12 min-w-12 rounded-full px-3 text-sm font-semibold text-stamp active:bg-stamp-wash"
          lang={lang === "en" ? "ur" : "en"}
        >
          {t("otherLang", lang)}
        </button>
      </div>
    </header>
  );
}
