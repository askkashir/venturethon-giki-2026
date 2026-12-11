# AGENTS.md — project context for any coding agent

Read this first, then `HANDOFF.md`. `CLAUDE.md` imports this file, so Claude Code and
GPT/Codex read the same rules. Edit this file, never a copy.

## Event
- Venturethon at GIKI, theme "AI for the Next Billion". 6 hours: 00:00 to 06:00 PKT, 12 Dec 2026.
- Build a working AI prototype for an underserved community in Pakistan or another emerging
  market. It must remove at least one barrier: language, connectivity, affordability,
  accessibility or digital literacy.
- Judges and visitors use the demo themselves at our table. It must work first try.
- Claude Code will also review this repo, so the docs must explain the system.
- Deliverables: public GitHub repo with README, Devpost text (Who / Barrier / Value, tested
  or estimated / How it works), station card (problem in one sentence, how to use it in one
  sentence, known weakness, credits). Drafts live in `docs/SUBMISSION.md`.

## Status
- Idea: **not chosen yet**. No app code exists. When the idea arrives, refine this plan first.
- Owner: Raja directs and decides. Agents write the code.

## Product rules (apply to every idea)
1. A few strong features that work end to end: one core flow, then at most two supporting
   features. Cut anything that is not working by the feature freeze.
2. The core AI loop must work end to end before any polish. A beautiful screen whose AI call
   fails at the table loses.
3. No login, no sign-up. A judge opens it and uses it.
4. The first screen says what to do in one line and offers "Try a sample", so a judge who
   does not speak Urdu can finish the flow in under 60 seconds.
5. Demo mode: seeded sample inputs and cached sample answers, so the demo still works if the
   venue Wi-Fi or an AI API fails. Demo data is labelled as demo data in the UI.
6. Never claim in the UI, README or Devpost something the app does not do.

## Tech stack (minimal; reason for each)
| Part | Choice | Why |
|---|---|---|
| App | Next.js (App Router) + TypeScript | One project for pages and server routes; keys stay on the server; Raja's default. |
| Styling | Tailwind CSS v4 + CSS variables for design tokens | Fast to write; tokens keep the look consistent. No component kit: shadcn defaults read as a template. |
| AI | Anthropic SDK (`@anthropic-ai/sdk`), server-side only | Strong Urdu and Roman Urdu; structured outputs give validated JSON. Model choice is a decision for Raja (see below). |
| Voice (only if the idea needs it) | Decide with the idea: Uplift AI (Pakistani, Urdu/Punjabi/Balochi voices), ElevenLabs, Deepgram or Soniox; browser Web Speech API as fallback | Claude does not do speech. Test the chosen API in the first 30 minutes of building. |
| Data | None by default; device storage (IndexedDB/localStorage). Supabase Postgres only if the idea needs shared data | No accounts, private by default, works offline. |
| Validation | Zod on every API input and every AI output | Bad input and malformed AI output fail safely. |
| Offline | Hand-written service worker caching the app shell + demo samples | Works on weak networks; no extra library. |
| Tests | Vitest for core logic; one Playwright smoke test of the main flow with AI mocked, if time | Proves the main flow without spending API credit. |
| Deploy | Vercel | Zero-config for Next.js, QR code lets judges try it on their own phone. Coolify VPS is slower to set up for 6 hours. |
| Package manager | npm | Already installed; nothing extra. |

App AI model (Raja decides once the idea is known): `claude-opus-5-5` at low effort is the
default for quality; `claude-haiku-5-5` is far faster and cheaper, which suits a live table
demo and the affordability story. Do not switch models without his word.

## Security and reliability (must hold)
- Secrets only in `.env.local` and Vercel env vars. `.env.example` lists key names only.
- All AI and speech calls go through server routes. The browser never sees a key.
- Every route: Zod-validated input, max payload size, 20 s timeout, friendly error in the
  user's language, and a fallback (retry button, cached sample, or text input instead of voice).
- Simple per-IP rate limit on AI routes so a busy table cannot burn the budget.
- Treat user text as data in prompts; validate AI output against a schema before showing it.
- Store no personal data on a server. Shared phones: offer "clear my data".

## Barrier constraints (pick the ones that fit the idea)
- **Low-end devices:** design for a 360 x 640 Android screen, 2-3 GB RAM. First-load JS under
  ~150 KB gzipped. No heavy animation libraries. Test with 4x CPU throttle.
- **Weak connectivity:** app shell cached; offline is a designed state, not an error; every
  network action shows progress and can be retried; small payloads (compressed audio, text first).
  Test on "Slow 4G" and offline.
- **Language:** Urdu first, English toggle. Accept Roman Urdu input, since most people type
  Urdu in Latin letters. RTL layout using logical CSS properties. All UI strings in one
  dictionary file (ur + en), never hard-coded in components.
- **Low literacy:** voice in and voice out; one primary action per screen; icons always with a
  label; read results back; no forms where a question will do.
- **Affordability:** no install (web), no sign-up, low data use, free tiers. State the cost per
  use in the Devpost text.
- **Accessibility:** WCAG AA contrast, visible focus, touch targets of 48 px or more, reduced
  motion respected, labels for screen readers in both languages.

## Design direction (principles; the final design comes after the idea)
- UI gets most of the build time, but only after the core AI loop works.
- Rooted in the user's world, not SaaS: take materials from the domain (a shop ledger, a
  school copy, a pharmacy slip, a mobile-load card). Avoid kitsch (truck-art pastiche, flag green).
- Urdu typography is the hero: a Nastaliq face set with care (size, line-height), not a
  translation added at the end.
- Restrained palette: ink, paper, one accent. No gradients, glows, glass, neon, purple, or
  emoji used as icons.
- Big type, generous spacing, one thing per screen, obvious next step.
- Motion only to explain state (listening, thinking, done).
- Copy sounds like a helpful local person: short, plain, Urdu first.

## Skills and when to use them
Installed globally on Raja's laptop (Dec 12). Use only these during the event:
- **impeccable** (backbone): `/impeccable init` once the idea is set to write the design
  context; its hook checks every UI edit for slop; `/impeccable critique` and
  `/impeccable audit` at the polish pass; `npx impeccable detect http://localhost:3000` for
  contrast and tiny-text checks on the rendered page.
- **hallmark** (kickoff only): deal three directions, Raja picks one in 10 minutes. Then
  impeccable owns the design rules, so the two never conflict.
- **unslop** (optional, once): a final redline pass on the hero screen if it still looks generated.
- Not used: apple-design (built for Apple platforms; our users are on Android browsers) and
  ui-ux-pro-max (catalog of generic styles; pulls toward templates).
- **gstack** (installed with the `gstack-` prefix): `/gstack-office-hours` for 15 minutes when
  the idea arrives, to sharpen who, barrier and value; `/gstack-review` before committing the
  AI route and any security-sensitive chunk. Skipped: `/gstack-ship` (no PR flow), the long
  planning reviews (no time).
- Raja's own skills: `blueprint` to turn the idea into chunks, `qa` to test every chunk in the
  browser, `handoff` when switching sessions or accounts.

## Model split for coding (Claude)
- **Opus 5.5:** idea plan, scaffold and design system, every UI screen, the AI route and its
  prompts, security and fallbacks, the final polish and review.
- **Sonnet 5.5:** README, ARCHITECTURE and HANDOFF updates, Devpost and station card drafts,
  tests, QA walks, small components that copy an existing pattern.
- Switch with the model picker for a routine chunk, or hand it to a Sonnet subagent.

## Time plan (PKT; submit by 05:30, not 06:00)
| Time | Work |
|---|---|
| 00:00-00:50 | Skills installed, research, this plan, repo set up (done) |
| 00:50-01:10 | Idea lock: office-hours, blueprint, chunk list, cut list, API keys needed |
| 01:10-01:45 | Foundation: scaffold, tokens and Urdu type, RTL shell, AI route spike end to end, first Vercel deploy |
| 01:45-03:30 | Core flow, then up to two supporting features; each chunk: build, QA, commit, update docs |
| 03:30-04:15 | Polish pass (impeccable critique/audit), demo mode, offline and low-end checks |
| 04:15-04:45 | Full QA with the `qa` skill; fix. **Feature freeze 04:45** |
| 04:45-05:10 | Backup video (90 s) and screenshots; README and ARCHITECTURE final |
| 05:10-05:30 | Devpost text, station card, repo made public, final push, submit |
| 05:30-06:00 | Buffer; rehearse the 60-second table pitch |

## Repo conventions
- Folders (once scaffolded): `src/app` routes and pages, `src/components` UI, `src/lib` AI
  client, prompts, schemas, offline logic, `src/content` ur/en strings, `public` service
  worker and static files, `tests` Vitest and Playwright.
- Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `test:`), one per
  meaningful chunk, subject under 72 chars, body says why. Never "update" or "fix stuff".
  Never claim in a commit what is not in it.
- Commit and push after every chunk. Never commit `.env*` (except `.env.example`), keys, or
  debug files.
- Update README, ARCHITECTURE, HANDOFF and `docs/SUBMISSION.md` at each milestone, not at the end.
- Descriptive names; short comments only where the logic is not obvious; no dead code or
  leftover `console.log`.
- Never print secret values; key names only.

## If you are GPT/Codex on the backup laptop
Read `HANDOFF.md` and continue from "Next". The skills above are not installed there; the
rules in this file are enough. Optional installs: `npx impeccable install --providers=codex`,
`npx skills add nutlope/hallmark -g -a codex`.
