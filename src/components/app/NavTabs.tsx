import { t, type Lang, type StringKey } from "@/content/strings";

export type Tab = "today" | "entries" | "products" | "report";

const TABS: { id: Tab; key: StringKey; icon: React.ReactNode }[] = [
  {
    id: "today",
    key: "tabToday",
    icon: <path d="M4 12h4l2-5 4 10 2-5h4" />,
  },
  {
    id: "entries",
    key: "tabEntries",
    icon: <path d="M6 3.5h12v17H6zM9 8h6M9 12h6M9 16h4" />,
  },
  {
    id: "products",
    key: "tabProducts",
    icon: <path d="M4 8l8-4 8 4-8 4zM4 8v8l8 4 8-4V8M12 12v8" />,
  },
  {
    id: "report",
    key: "tabReport",
    icon: <path d="M5 20V10M10 20V4M15 20v-7M20 20v-4" />,
  },
];

/** Three places, always in the same spot. Icon plus label, never an icon alone. */
export function NavTabs({ tab, lang, onChange }: { tab: Tab; lang: Lang; onChange: (t: Tab) => void }) {
  return (
    <nav aria-label="Bolta Khata" className="mx-3 grid grid-cols-4 gap-1 rounded-full bg-surface p-1">
      {TABS.map((item) => {
        const on = tab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={on ? "page" : undefined}
            onClick={() => onChange(item.id)}
            className={`flex min-h-12 items-center justify-center gap-1.5 rounded-full text-sm font-semibold ${
              on ? "bg-stamp-wash text-stamp" : "text-muted active:bg-ground"
            }`}
            lang={lang}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {item.icon}
            </svg>
            {t(item.key, lang)}
          </button>
        );
      })}
    </nav>
  );
}
