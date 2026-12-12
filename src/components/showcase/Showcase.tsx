"use client";

// Showcase page for judges. GSAP + Lenis are imported only here, so they never reach /app.
// Motion explains the product (voice → written line → ledger row). With reduced motion,
// everything is shown in its final state and Lenis is not started.
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { showcase as S } from "@/content/showcase";

const BARS = 36;
// Fixed bar heights (not random) so server and client render the same markup.
const BAR_H = Array.from({ length: BARS }, (_, i) =>
  Math.round((0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))) * 1000) / 1000,
);

const toneClass = { in: "text-in", out: "text-out", credit: "text-credit" } as const;

function AppLink({ className = "" }: { className?: string }) {
  return (
    <a
      href="/app"
      target="_blank"
      rel="noopener"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-stamp px-6 text-base font-semibold text-white hover:bg-stamp-deep ${className}`}
    >
      {S.cta}
      <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M5 11 11 5M6 5h5v5" />
      </svg>
    </a>
  );
}

function Kicker({ children }: { children: string }) {
  return <p className="text-sm font-semibold text-stamp">{children}</p>;
}

export function Showcase() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const lenis = new Lenis({ lerp: 0.12 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Hero: copy rises in, then a looping demo: voice → Urdu line writes itself → row → stamp.
      gsap.from("[data-rise]", { y: 28, opacity: 0, duration: 0.8, stagger: 0.08, ease: "power3.out", delay: 0.1 });

      const demo = gsap.timeline({ repeat: -1, repeatDelay: 2.2, delay: 0.8 });
      demo
        .set("[data-heard]", { clipPath: "inset(0 0 0 100%)" })
        .set("[data-cell]", { opacity: 0, y: 8 })
        .set("[data-hero-stamp]", { opacity: 0, scale: 1.5 })
        .set("[data-bar]", { scaleY: 0.15 })
        .to("[data-bar]", {
          scaleY: (i) => BAR_H[i],
          duration: 0.22,
          ease: "sine.inOut",
          stagger: { each: 0.02, repeat: 5, yoyo: true },
        })
        .to("[data-bar]", { scaleY: 0.15, duration: 0.3 }, ">-0.1")
        // Urdu is written right to left, so the line is revealed from the right edge.
        .to("[data-heard]", { clipPath: "inset(0 0 0 0%)", duration: 1.4, ease: "power1.inOut" }, "<")
        .to("[data-cell]", { opacity: 1, y: 0, duration: 0.4, stagger: 0.12, ease: "power2.out" }, ">-0.1")
        .to("[data-hero-stamp]", { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2)" }, ">0.1");

      // Section headings and blocks rise in as they enter.
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 32,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });

      // Problem: the day's money events stack up, then the question lands.
      gsap.from("[data-event]", {
        x: -24,
        opacity: 0,
        stagger: 0.15,
        duration: 0.5,
        ease: "power2.out",
        scrollTrigger: { trigger: "[data-events]", start: "top 75%" },
      });
      gsap.from("[data-question]", {
        opacity: 0,
        y: 20,
        duration: 0.7,
        scrollTrigger: { trigger: "[data-question]", start: "top 85%" },
      });

      // How it works: each word lights up and fills its field. Pinned and scrubbed on wide
      // screens; plays once on phones, where pinning feels heavy.
      const mm = gsap.matchMedia();
      const buildWords = (tl: gsap.core.Timeline) => {
        tl.set("[data-field-value]", { opacity: 0 });
        S.how.words.forEach((w) => {
          tl.to(`[data-word="${w.field}"]`, { color: "var(--stamp)", backgroundColor: "var(--stamp-wash)", duration: 0.3 })
            .to(`[data-field="${w.field}"]`, { borderColor: "var(--stamp)", duration: 0.2 }, "<")
            .to(`[data-field="${w.field}"] [data-field-value]`, { opacity: 1, duration: 0.3 }, "<0.1")
            .to(`[data-word="${w.field}"]`, { color: "var(--ink)", backgroundColor: "transparent", duration: 0.3 }, ">0.2")
            .to(`[data-field="${w.field}"]`, { borderColor: "var(--line)", duration: 0.2 }, "<");
        });
        tl.from("[data-how-stamp]", { opacity: 0, scale: 1.5, duration: 0.3, ease: "back.out(2)" });
      };
      mm.add("(min-width: 900px)", () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: "[data-how-pin]", start: "top top", end: "+=1400", scrub: 0.6, pin: true },
        });
        buildWords(tl);
      });
      mm.add("(max-width: 899px)", () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: "[data-how-pin]", start: "top 60%" } });
        buildWords(tl);
      });

      // Offline: numbers count up from zero.
      gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
        const target = Number(el.dataset.count);
        const decimals = Number(el.dataset.decimals ?? 0);
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target,
          duration: 1.2,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
          onUpdate: () => {
            el.textContent = obj.v.toFixed(decimals);
          },
        });
      });

      // Offline: the signal bars drop out, the "saved" tick stays.
      gsap.to("[data-signal]", {
        opacity: 0.15,
        stagger: 0.12,
        duration: 0.3,
        scrollTrigger: { trigger: "[data-signal-wrap]", start: "top 70%" },
      });
    }, root);

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <div ref={root} className="bg-ground text-ink">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-line bg-ground/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <span className="flex items-center gap-3">
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 32 32" className="shrink-0 self-center">
              <rect width="32" height="32" rx="7" fill="#5a3ea1" />
              <rect x="8" y="9" width="16" height="2.6" rx="1.3" fill="#f4f3ef" />
              <rect x="8" y="14.7" width="11" height="2.6" rx="1.3" fill="#f4f3ef" />
              <rect x="8" y="20.4" width="14" height="2.6" rx="1.3" fill="#f4f3ef" />
            </svg>
            <span className="flex items-baseline gap-3">
            <span className="text-lg font-bold tracking-tight">{S.name}</span>
            <span lang="ur" className="hidden text-base text-muted sm:inline" style={{ lineHeight: 1.6 }}>
              {S.nameUr}
            </span>
            </span>
          </span>
          <AppLink className="min-h-11 px-5 text-sm" />
        </div>
      </header>

      <main>
        {/* 1. Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-14 pb-20 md:grid-cols-[1.05fr_1fr] md:pt-24 md:pb-28">
          <div>
            <p data-rise className="text-sm font-semibold text-stamp">
              {S.hero.kicker}
            </p>
            <h1 data-rise className="mt-4 text-[2.6rem] leading-[1.02] font-extrabold tracking-[-0.03em] md:text-7xl">
              {S.hero.title}
            </h1>
            <p data-rise lang="ur" dir="rtl" className="mt-4 text-2xl text-muted md:text-3xl" style={{ lineHeight: 2 }}>
              {S.hero.titleUr}
            </p>
            <p data-rise className="mt-4 max-w-[34rem] text-lg leading-relaxed text-muted">
              {S.hero.body}
            </p>
            <div data-rise className="mt-8 flex flex-wrap items-center gap-4">
              <AppLink />
              <span className="text-sm text-muted">{S.ctaNote}</span>
            </div>
          </div>

          {/* The khata page: voice in, written line, ledger row, stamp */}
          <div data-rise className="relative rounded-3xl border border-line bg-surface p-6 shadow-[0_1px_0_var(--line)] md:p-8">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-stamp text-white">
                <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="3" width="6" height="12" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </span>
              <div aria-hidden className="flex h-10 flex-1 items-center gap-[3px]">
                {BAR_H.map((h, i) => (
                  <span
                    key={i}
                    data-bar
                    className="block h-full flex-1 origin-center rounded-full bg-stamp"
                    style={{ transform: `scaleY(${h})` }}
                  />
                ))}
              </div>
            </div>

            <div className="mt-6 border-t border-line pt-5">
              <p className="text-xs font-semibold text-muted">Heard</p>
              <p data-heard lang="ur" dir="rtl" className="mt-1 text-[1.7rem] md:text-3xl" style={{ lineHeight: 2.1 }}>
                {S.hero.heardUr}
              </p>
              <p className="text-sm text-muted italic">“{S.hero.heardRoman}”</p>
            </div>

            <div className="relative mt-5 grid grid-cols-[1fr_1fr_auto_auto] items-baseline gap-x-4 rounded-2xl bg-ground px-4 py-4">
              <span data-cell className="font-semibold">{S.hero.row.type}</span>
              <span data-cell className="text-muted">{S.hero.row.item}</span>
              <span data-cell className="tabular text-muted">{S.hero.row.qty}</span>
              <span data-cell className="tabular text-xl font-bold text-in">{S.hero.row.total}</span>
              <span
                data-hero-stamp
                className="absolute -top-4 right-4 rotate-[-8deg] rounded-md border-2 border-stamp px-2 py-0.5 text-xs font-extrabold tracking-wide text-stamp uppercase bg-surface"
              >
                {S.hero.saved}
              </span>
            </div>
          </div>
        </section>

        {/* 2. Problem */}
        <section className="border-t border-line bg-surface">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-2 md:py-28">
            <div data-reveal>
              <Kicker>{S.problem.kicker}</Kicker>
              <h2 className="mt-3 text-4xl leading-tight font-extrabold tracking-[-0.02em] md:text-5xl">{S.problem.title}</h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">{S.problem.body}</p>
            </div>
            <div>
              <ul data-events className="divide-y divide-line rounded-2xl border border-line">
                {S.problem.events.map((e) => (
                  <li data-event key={e.label} className="flex items-baseline justify-between px-5 py-4">
                    <span>{e.label}</span>
                    <span className={`tabular font-semibold ${toneClass[e.tone as keyof typeof toneClass]}`}>{e.amount}</span>
                  </li>
                ))}
              </ul>
              <p data-question className="mt-6 text-2xl font-bold">
                {S.problem.question} <span className="text-out">{S.problem.answer}</span>
              </p>
            </div>
          </div>
        </section>

        {/* 3. How it works (pinned on wide screens) */}
        <section data-how-pin className="border-t border-line bg-ground">
          <div className="mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-center px-5 py-20">
            <div data-reveal className="max-w-2xl">
              <Kicker>{S.how.kicker}</Kicker>
              <h2 className="mt-3 text-4xl leading-tight font-extrabold tracking-[-0.02em] md:text-5xl">{S.how.title}</h2>
              <p className="mt-5 text-lg leading-relaxed text-muted">{S.how.body}</p>
            </div>

            <div className="mt-12 grid items-center gap-8 md:grid-cols-[1.1fr_1fr]">
              <p lang="ur" dir="rtl" className="flex flex-wrap gap-x-2 text-4xl md:text-5xl" style={{ lineHeight: 2.2 }}>
                {S.how.words.map((w) => (
                  <span key={w.field} data-word={w.field} className="rounded-xl px-2">
                    {w.ur}
                  </span>
                ))}
              </p>
              <div className="relative grid grid-cols-2 gap-3">
                {S.how.fields.map((f) => {
                  const w = S.how.words.find((x) => x.field === f.key)!;
                  return (
                    <div key={f.key} data-field={f.key} className="rounded-2xl border-2 border-line bg-surface px-4 py-3">
                      <p className="text-xs font-semibold text-muted">{f.label}</p>
                      <p data-field-value className={`tabular mt-1 text-2xl font-bold ${f.key === "total" ? "text-in" : ""}`}>
                        {w.value}
                      </p>
                      <p className="text-xs text-muted italic">“{w.roman}”</p>
                    </div>
                  );
                })}
                <span
                  data-how-stamp
                  className="absolute -right-2 -bottom-4 rotate-[-8deg] rounded-md border-2 border-stamp bg-surface px-2 py-0.5 text-xs font-extrabold tracking-wide text-stamp uppercase"
                >
                  {S.hero.saved}
                </span>
              </div>
            </div>

            <ol data-reveal className="mt-16 grid gap-6 sm:grid-cols-2 md:grid-cols-4">
              {S.how.steps.map((s) => (
                <li key={s.n} className="border-t-2 border-ink pt-3">
                  <p className="tabular text-sm font-bold text-stamp">{s.n}</p>
                  <p className="mt-1 font-bold">{s.title}</p>
                  <p className="mt-1 text-sm text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 4. Works offline */}
        <section className="border-t border-line bg-ink text-ground">
          <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
            <div className="grid gap-10 md:grid-cols-[1fr_auto] md:items-end">
              <div data-reveal className="max-w-2xl">
                <p className="text-sm font-semibold text-on-ink-stamp">{S.offline.kicker}</p>
                <h2 className="mt-3 text-4xl leading-tight font-extrabold tracking-[-0.02em] md:text-5xl">{S.offline.title}</h2>
                <p className="mt-5 text-lg leading-relaxed text-on-ink">{S.offline.body}</p>
              </div>
              <div data-signal-wrap aria-hidden className="flex items-end gap-1.5">
                {[14, 22, 30, 38].map((h) => (
                  <span key={h} data-signal className="w-3 rounded-sm bg-ground" style={{ height: h }} />
                ))}
                <span className="ms-3 rounded-full border border-on-ink px-3 py-1 text-sm">Offline · still saving</span>
              </div>
            </div>

            <dl className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-ink-line sm:grid-cols-2 md:grid-cols-4">
              {S.offline.stats.map((s) => (
                <div key={s.label} className="bg-ink p-6">
                  <dt className="sr-only">{s.label}</dt>
                  <dd>
                    <span className="tabular text-5xl font-extrabold tracking-tight">
                      <span data-count={s.value} data-decimals={s.decimals ?? 0}>
                        {s.decimals ? s.value.toFixed(s.decimals) : s.value}
                      </span>
                      <span className="text-2xl">{s.suffix}</span>
                    </span>
                    <p className="mt-2 text-sm text-on-ink">{s.label}</p>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 flex flex-wrap items-baseline gap-x-3 text-lg">
              <span className="text-3xl font-extrabold">{S.offline.zero}</span>
              <span className="text-on-ink">{S.offline.zeroLabel}</span>
            </p>
            <p className="mt-4 text-sm text-on-ink-faint">{S.offline.note}</p>
          </div>
        </section>

        {/* 5. Who it's for */}
        <section className="border-t border-line bg-ground">
          <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
            <div data-reveal className="max-w-2xl">
              <Kicker>{S.who.kicker}</Kicker>
              <h2 className="mt-3 text-4xl leading-tight font-extrabold tracking-[-0.02em] md:text-5xl">{S.who.title}</h2>
            </div>
            <ul className="mt-12 grid gap-5 md:grid-cols-3">
              {S.who.people.map((p) => (
                <li data-reveal key={p.title} className="flex flex-col rounded-3xl border border-line bg-surface p-6">
                  <p className="text-xl font-bold">{p.title}</p>
                  <p className="mt-2 text-muted">{p.body}</p>
                  <div className="mt-auto pt-6">
                    <p lang="ur" dir="rtl" className="text-2xl" style={{ lineHeight: 2.1 }}>
                      {p.sayUr}
                    </p>
                    <p className="text-sm text-muted">{p.say}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 6. What changes + CTA */}
        <section className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
            <div data-reveal className="max-w-2xl">
              <Kicker>{S.change.kicker}</Kicker>
              <h2 className="mt-3 text-4xl leading-tight font-extrabold tracking-[-0.02em] md:text-5xl">{S.change.title}</h2>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {[S.change.before, S.change.after].map((col, i) => (
                <div
                  data-reveal
                  key={col.title}
                  className={`rounded-3xl p-6 md:p-8 ${i ? "bg-stamp-wash" : "border border-line bg-ground"}`}
                >
                  <p className={`font-bold ${i ? "text-stamp" : "text-muted"}`}>{col.title}</p>
                  <ul className="mt-4 space-y-3">
                    {col.items.map((it) => (
                      <li key={it} className="flex gap-3 text-lg">
                        <span aria-hidden className={`mt-2.5 h-2 w-2 shrink-0 rounded-full ${i ? "bg-stamp" : "bg-line"}`} />
                        {it}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div data-reveal className="mt-20 flex flex-col items-start gap-5 border-t border-line pt-14 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-4xl font-extrabold tracking-[-0.02em] md:text-6xl">{S.end.title}</h2>
                <p lang="ur" dir="rtl" className="mt-2 text-2xl text-muted" style={{ lineHeight: 2 }}>
                  {S.end.titleUr}
                </p>
                <p className="mt-2 text-muted">{S.end.body}</p>
              </div>
              <AppLink className="min-h-14 px-8 text-lg" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-8 text-sm text-muted">{S.credits}</p>
      </footer>
    </div>
  );
}
