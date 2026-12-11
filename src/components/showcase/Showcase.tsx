"use client";

// Showcase page for judges, built as a mobile-load scratch card. GSAP + Lenis are imported
// only here, so they never reach /app. Two authored moments: the hero's silver strip (scratch
// it to see what the phone wrote) and the pinned sentence-to-row scrub. With reduced motion,
// the strip starts revealed, nothing is pinned and Lenis is not started.
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { showcase as S } from "@/content/showcase";
import "./showcase.css";

const BARS = 44;
// Fixed bar heights (not random) so server and client render the same markup.
const BAR_H = Array.from({ length: BARS }, (_, i) =>
  Math.round((0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))) * 1000) / 1000,
);

function ArrowOut({ size = 18 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M5 11 11 5M6 5h5v5" />
    </svg>
  );
}

function AppLink({ big = false }: { big?: boolean }) {
  return (
    <a href="/app" target="_blank" rel="noopener" className={`sc-cta ${big ? "sc-cta--big" : ""}`}>
      {S.cta}
      <ArrowOut size={big ? 22 : 18} />
    </a>
  );
}

function Perf() {
  return <div className="sc-perf" aria-hidden />;
}

// Small seeded random, so the foil grain looks the same on every load.
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type TicketState = "covered" | "speaking" | "scratching" | "revealed";

function ScratchTicket() {
  const box = useRef<HTMLDivElement>(null);
  const foil = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const moves = useRef(0);
  const touched = useRef(false);
  const timers = useRef<number[]>([]);
  const [state, setState] = useState<TicketState>("covered");
  const stateRef = useRef<TicketState>("covered");
  const set = (s: TicketState) => {
    stateRef.current = s;
    setState(s);
  };

  const paint = useCallback(() => {
    const c = foil.current;
    const b = box.current;
    if (!c || !b) return;
    const { width, height } = b.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#bcb8ae";
    ctx.fillRect(0, 0, width, height);
    const r = rng(1212);
    for (let i = 0; i < (width * height) / 22; i++) {
      ctx.fillStyle = r() > 0.4 ? "rgba(255,255,255,0.38)" : "rgba(52,47,38,0.16)";
      ctx.fillRect(r() * width, r() * height, 1.4, 1.4);
    }
    const family = getComputedStyle(c).getPropertyValue("--font-sc").trim() || "sans-serif";
    ctx.font = `800 15px ${family}, sans-serif`;
    ctx.fillStyle = "rgba(48,43,34,0.34)";
    const word = `${S.hero.foil}   ·   `;
    const w = ctx.measureText(word).width;
    for (let y = 28, row = 0; y < height; y += 30, row++) {
      for (let x = row % 2 ? -w / 2 : 0; x < width; x += w) ctx.fillText(word, x, y);
    }
    last.current = null;
    moves.current = 0;
  }, []);

  const cleared = () => {
    const c = foil.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return 0;
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 4 * 24) {
      total++;
      if (data[i] < 128) clear++;
    }
    return total ? clear / total : 0;
  };

  const scratch = useCallback((x: number, y: number) => {
    const ctx = foil.current?.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 46;
    const p = last.current ?? { x: x - 0.1, y };
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    last.current = { x, y };
  }, []);

  const reveal = () => set("revealed");

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stateRef.current !== "covered") return;
    if (e.pointerType !== "mouse" && e.buttons === 0) return;
    touched.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    scratch(e.clientX - rect.left, e.clientY - rect.top);
    if (++moves.current % 10 === 0 && cleared() > 0.5) reveal();
  };

  // Play: the waveform "speaks", then a hand scratches the strip in a zigzag.
  const play = useCallback(() => {
    const b = box.current;
    if (!b || stateRef.current === "speaking" || stateRef.current === "scratching") return;
    paint();
    set("speaking");
    const t = window.setTimeout(() => {
      set("scratching");
      const { width, height } = b.getBoundingClientRect();
      const pts: { x: number; y: number }[] = [];
      const passes = Math.max(4, Math.ceil(height / 34));
      for (let k = 0; k <= passes; k++) {
        pts.push({ x: k % 2 ? width - 10 : 10, y: 12 + ((height - 24) * k) / passes });
      }
      const dur = 1300;
      const start = performance.now();
      last.current = null;
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / dur);
        const f = p * (pts.length - 1);
        const i = Math.min(pts.length - 2, Math.floor(f));
        const local = f - i;
        scratch(pts[i].x + (pts[i + 1].x - pts[i].x) * local, pts[i].y + (pts[i + 1].y - pts[i].y) * local);
        if (p < 1) requestAnimationFrame(step);
        else set("revealed");
      };
      requestAnimationFrame(step);
    }, 1900);
    timers.current.push(t);
  }, [paint, scratch]);

  const cover = () => {
    paint();
    set("covered");
  };

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      set("revealed");
      return;
    }
    paint();
    const onResize = () => stateRef.current === "covered" && paint();
    window.addEventListener("resize", onResize);
    // Play once on its own if the visitor has not started scratching.
    const t = window.setTimeout(() => !touched.current && play(), 1400);
    const list = timers.current;
    list.push(t);
    return () => {
      window.removeEventListener("resize", onResize);
      list.forEach((id) => window.clearTimeout(id));
    };
  }, [paint, play]);

  const busy = state === "speaking" || state === "scratching";

  return (
    <div className="sc-ticket" data-state={state}>
      <div className="sc-said">
        <button type="button" className="sc-play" onClick={play} disabled={busy}>
          <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M4 2.5v11l9-5.5z" />
          </svg>
          {S.hero.play}
        </button>
        <span className="sc-label sc-said-label">{S.hero.said}</span>
        <div className="sc-wave" aria-hidden>
          {BAR_H.map((h, i) => (
            <i key={i} style={{ ["--h" as string]: h, animationDelay: `${(i % 7) * 0.05}s` }} />
          ))}
        </div>
        <p className="sc-said-text">“{S.hero.heardRoman}”</p>
      </div>

      <div className="sc-strip" ref={box}>
        <div className="sc-strip-under">
          {S.hero.row.map((c) => (
            <div key={c.label} className="sc-cell">
              <span className="sc-label">{c.label}</span>
              <span className="sc-display sc-cell-val">{c.value}</span>
            </div>
          ))}
          <div className="sc-strip-heard">
            <span className="sc-display sc-stamp">{S.hero.saved}</span>
            <p className="sc-ur" lang="ur" dir="rtl">
              {S.hero.heardUr}
            </p>
          </div>
        </div>
        <canvas
          ref={foil}
          className="sc-foil"
          aria-hidden
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => (last.current = null)}
        />
      </div>

      <div className="sc-hint">
        <span>{S.hero.hint}</span>
        {state === "revealed" && (
          <button type="button" onClick={cover}>
            {S.hero.again}
          </button>
        )}
      </div>
    </div>
  );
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
      // The day's money arrives line by line, then the unanswered total.
      gsap.from("[data-tally] li", {
        x: -24,
        opacity: 0,
        duration: 0.5,
        stagger: 0.09,
        ease: "power3.out",
        scrollTrigger: { trigger: "[data-tally]", start: "top 75%" },
      });

      // Laptop: pin the sentence and scrub each spoken word into its ledger column.
      const mm = gsap.matchMedia();
      mm.add("(min-width: 900px)", () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: "[data-how]", pin: true, start: "top top", end: "+=1800", scrub: 0.6 },
        });
        gsap.set("[data-val]", { opacity: 0, y: -48 });
        gsap.set("[data-step]", { opacity: 0.35 });
        S.how.words.forEach((w, i) => {
          tl.to(`[data-word="${i}"]`, { backgroundColor: "#17140f", color: "#f3b21b", duration: 0.4 })
            .to(`[data-val="${w.field}"]`, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, "<0.15")
            .to(`[data-step="${i}"]`, { opacity: 1, duration: 0.3 }, "<")
            .to(`[data-word="${i}"]`, { backgroundColor: "rgba(23,20,15,0)", color: "#17140f", duration: 0.3 }, "+=0.35");
        });
        tl.to({}, { duration: 0.6 });
      });
    }, root);

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <div ref={root} className="sc">
      {/* Card front */}
      <header className="sc-front">
        <div className="sc-wrap">
          <div className="sc-top">
            <div>
              <div className="sc-brand">
                <span className="sc-display sc-wordmark">{S.name}</span>
                <span className="sc-ur sc-brand-ur" lang="ur" dir="rtl">
                  {S.nameUr}
                </span>
              </div>
              <p className="sc-label sc-tagline">{S.tagline}</p>
            </div>
            <div className="sc-value">
              <span className="sc-display sc-value-num">{S.hero.faceValue}</span>
              <span className="sc-value-meta">
                <span className="sc-label">{S.hero.faceLabel}</span>
                <span>{S.hero.faceSub}</span>
              </span>
            </div>
          </div>

          <div className="sc-mast">
            <h1 className="sc-display sc-h1">{S.hero.title}</h1>
            <p className="sc-ur sc-h1-ur" lang="ur" dir="rtl">
              {S.hero.titleUr}
            </p>
          </div>

          <ScratchTicket />

          <div className="sc-foot">
            <p className="sc-body">{S.hero.body}</p>
            <ol className="sc-fine">
              {S.hero.steps.map((s, i) => (
                <li key={s}>
                  <span>{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            <div className="sc-act">
              <AppLink />
              <p>{S.ctaNote}</p>
            </div>
          </div>
        </div>
      </header>

      <Perf />

      {/* The problem: the day's money, never counted */}
      <section className="sc-night sc-sec">
        <div className="sc-wrap sc-split">
          <div>
            <h2 className="sc-display sc-h2">{S.problem.title}</h2>
            <p className="sc-lede">{S.problem.body}</p>
            <p className="sc-q">
              {S.problem.question}
              <strong className="sc-display">{S.problem.answer}</strong>
            </p>
          </div>
          <div>
            <ol className="sc-tally" data-tally>
              {S.problem.events.map((e) => (
                <li key={e.label}>
                  <span>{e.label}</span>
                  <b className={`sc-tone-${e.tone}`}>{e.amount}</b>
                </li>
              ))}
            </ol>
            <div className="sc-total">
              <span className="sc-label sc-soft">Left at night</span>
              <b aria-label="unknown">?</b>
            </div>
          </div>
        </div>
      </section>

      {/* How it works: one sentence, four columns */}
      <section className="sc-how" data-how>
        <div className="sc-wrap sc-how-inner">
          <div className="sc-how-head">
            <h2 className="sc-display sc-h2">{S.how.title}</h2>
            <p className="sc-lede">{S.how.body}</p>
          </div>
          <p className="sc-sentence" lang="ur" dir="ltr">
            {S.how.words.map((w, i) => (
              <span key={w.roman} className="sc-word" data-word={i}>
                <span className="sc-ur" dir="rtl">
                  {w.ur}
                </span>
                <small lang="en">{w.roman}</small>
              </span>
            ))}
          </p>
          <div className="sc-ledger">
            {S.how.fields.map((f) => {
              const word = S.how.words.find((w) => w.field === f.key);
              return (
                <div key={f.key}>
                  <span className="sc-label">{f.label}</span>
                  <span className="sc-display sc-cell-val" data-val={f.key}>
                    {word?.value}
                  </span>
                </div>
              );
            })}
          </div>
          <ol className="sc-steps">
            {S.how.steps.map((s, i) => (
              <li key={s.title} data-step={i}>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Perf />

      {/* Offline: the back of the card */}
      <section className="sc-paper sc-sec">
        <div className="sc-wrap sc-split">
          <div>
            <h2 className="sc-display sc-h2">{S.offline.title}</h2>
            <p className="sc-lede">{S.offline.body}</p>
            <p className="sc-offline-mark">
              <svg aria-hidden width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0" />
                <circle cx="12" cy="19" r="1.2" fill="currentColor" />
                <path d="M3 3l18 18" />
              </svg>
              Works with Wi-Fi and mobile data off.
            </p>
          </div>
          <div>
            <table className="sc-spec">
              <tbody>
                {S.offline.specs.map((s) => (
                  <tr key={s.label}>
                    <th scope="row">
                      {s.label}
                      <small>{s.sub}</small>
                    </th>
                    <td>{s.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="sc-note">{S.offline.note}</p>
          </div>
        </div>
      </section>

      <Perf />

      {/* Who it's for */}
      <section className="sc-sec">
        <div className="sc-wrap">
          <h2 className="sc-display sc-h2">{S.who.title}</h2>
          <ul className="sc-who">
            {S.who.people.map((p) => (
              <li key={p.title}>
                <div>
                  <h3 className="sc-display">{p.title}</h3>
                  <p>{p.body}</p>
                </div>
                <div className="sc-who-say">
                  <p className="sc-ur" lang="ur" dir="rtl">
                    {p.sayUr}
                  </p>
                  <span>“{p.say}”</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* What changes */}
      <section className="sc-night sc-sec">
        <div className="sc-wrap">
          <h2 className="sc-display sc-h2">{S.change.title}</h2>
          <div className="sc-change">
            <div className="sc-before">
              <h3 className="sc-display">{S.change.before.title}</h3>
              <ul>
                {S.change.before.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="sc-after">
              <h3 className="sc-display">{S.change.after.title}</h3>
              <ul>
                {S.change.after.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* The tear-off stub */}
      <section className="sc-end">
        <Perf />
        <div className="sc-wrap">
          <p className="sc-label sc-tear">
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" />
            </svg>
            {S.end.tear}
          </p>
          <div className="sc-end-grid">
            <h2 className="sc-display sc-h2">{S.end.title}</h2>
            <p className="sc-ur sc-end-ur" lang="ur" dir="rtl">
              {S.end.titleUr}
            </p>
          </div>
          <div className="sc-end-act">
            <AppLink big />
            <p>{S.end.body}</p>
          </div>
        </div>
      </section>

      <footer className="sc-night">
        <p className="sc-wrap sc-credits sc-soft">{S.credits}</p>
      </footer>
    </div>
  );
}
