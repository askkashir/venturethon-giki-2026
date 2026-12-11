"use client";
import { useEffect } from "react";
import { t, type Lang, type StringKey } from "@/content/strings";

export interface ToastMessage {
  id: number;
  key: StringKey;
  onUndo?: () => void;
}

/** Short confirmation above the dock, with an optional Undo. Hides itself after 5 s. */
export function Toast({ toast, lang, onDone }: { toast: ToastMessage | null; lang: Lang; onDone: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(onDone, 5000);
    return () => clearTimeout(id);
  }, [toast, onDone]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-44 z-10 flex justify-center px-4">
      {toast && (
        <div className="pointer-events-auto flex min-h-12 items-center gap-4 rounded-full bg-ink ps-5 pe-2 text-sm font-semibold text-white" lang={lang}>
          <span>{t(toast.key, lang)}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onDone();
              }}
              className="min-h-10 rounded-full px-4 text-[#cbbdf0] underline underline-offset-4"
            >
              {t("undo", lang)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
