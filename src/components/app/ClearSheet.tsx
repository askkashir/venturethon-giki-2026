"use client";
import { t, type Lang } from "@/content/strings";
import { Sheet } from "./Sheet";

export function ClearSheet({ lang, onConfirm, onClose }: { lang: Lang; onConfirm: () => void; onClose: () => void }) {
  return (
    <Sheet title={t("clearMyData", lang)} lang={lang} onClose={onClose}>
      <p className="pb-5 text-base">{t("clearConfirm", lang)}</p>
      <div className="flex flex-col gap-2.5">
        <button type="button" onClick={onConfirm} className="h-14 rounded-full bg-out text-lg font-bold text-white">
          {t("clearMyData", lang)}
        </button>
        <button type="button" onClick={onClose} className="h-12 rounded-full border border-line text-base font-semibold active:bg-ground">
          {t("cancel", lang)}
        </button>
      </div>
    </Sheet>
  );
}
