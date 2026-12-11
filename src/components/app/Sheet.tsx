"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { t, type Lang } from "@/content/strings";

/** Bottom sheet on a native <dialog>: focus trap, Escape to close, page behind is inert. */
export function Sheet({
  title,
  lang,
  onClose,
  children,
}: {
  title: string;
  lang: Lang;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // tap on the dimmed backdrop
      }}
      aria-label={title}
      className="m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-ink/40 sm:mx-auto sm:max-w-md"
      lang={lang}
    >
      <div className="mx-auto flex max-h-[92dvh] max-w-md flex-col rounded-t-3xl bg-surface text-ink">
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-1">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close", lang)}
            className="-me-2 flex size-12 items-center justify-center rounded-full text-muted active:bg-ground"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </dialog>
  );
}
