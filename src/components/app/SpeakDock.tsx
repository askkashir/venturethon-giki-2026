"use client";
import { t, type Lang, type StringKey } from "@/content/strings";
import type { SpeakPhase } from "@/hooks/useSpeak";
import type { ModelLoadState } from "@/lib/types";

function MicIcon() {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </svg>
  );
}

function statusLine(state: SpeakPhase): StringKey | null {
  if (state.phase === "notice") return state.key;
  if (state.phase === "preparing") return "modelLoading";
  if (state.phase === "listening") return "releaseToStop";
  return null;
}

/** The one main action (hold to speak) plus the two fallbacks. Fixed at the thumb. */
export function SpeakDock({
  lang,
  state,
  model,
  level,
  onPress,
  onRelease,
  onTypeInstead,
  onTrySample,
}: {
  lang: Lang;
  state: SpeakPhase;
  model: ModelLoadState;
  level: number;
  onPress: () => void;
  onRelease: () => void;
  onTypeInstead: () => void;
  onTrySample: () => void;
}) {
  const listening = state.phase === "listening";
  const busy = state.phase === "thinking" || state.phase === "preparing";
  const label =
    state.phase === "listening" ? "listening" : state.phase === "thinking" ? "thinking" : state.phase === "preparing" ? "modelLoading" : "holdToSpeak";
  const status = statusLine(state);
  const progress =
    state.phase === "preparing" && model.status === "downloading" && model.totalMB
      ? Math.min(100, Math.round((model.loadedMB / model.totalMB) * 100))
      : null;

  return (
    <div className="flex flex-col gap-2.5 border-t border-line bg-surface px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <p className="min-h-5 text-center text-sm font-medium text-muted" aria-live="polite" lang={lang}>
        {status ? t(status, lang) : ""}
        {progress !== null && <span className="tabular" lang="en">{` ${progress}%`}</span>}
      </p>
      <button
        type="button"
        aria-pressed={listening}
        aria-busy={busy}
        onPointerDown={(e) => {
          try {
            e.currentTarget.setPointerCapture(e.pointerId); // keep the hold if the thumb slides off
          } catch {
            // Some browsers refuse capture; the hold still works.
          }
          onPress();
        }}
        onPointerUp={onRelease}
        onPointerCancel={onRelease}
        onKeyDown={(e) => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            onPress();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") onRelease();
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative flex h-16 w-full touch-none select-none items-center justify-center gap-2.5 overflow-hidden rounded-full text-lg font-bold text-white ${
          listening ? "bg-stamp-deep" : "bg-stamp"
        }`}
        lang={lang}
      >
        {listening && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 start-0 bg-white/15 transition-[width] duration-100 motion-reduce:transition-none"
            style={{ width: `${Math.round(20 + level * 80)}%` }}
          />
        )}
        <span className="relative flex items-center gap-2.5">
          <MicIcon />
          {t(label, lang)}
        </span>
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
