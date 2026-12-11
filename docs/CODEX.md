# CODEX.md — brief for the core engineer (Codex / GPT)

You are one of two coding agents on a 6-hour hackathon team. Raja directs. Claude builds all
UI on branch `main`. **You build everything behind the UI on branch `core`.** You have no
other context than this repo, so read this file fully, then `AGENTS.md`, then `docs/SPEC.md`.

## 0. Status when you start (01:55 PKT, read this first)
- `main` has: the scaffold, every stub, the speech test report and its code, and the first
  real UI screen (`/app` Today). `core` has been moved up to the same commit, so you start
  with all of it. Nothing of yours is merged yet.
- **Speech is decided: Shruti Urdu** (Apache-2.0, ~32 MB ONNX, `onnxruntime-web`). Measured:
  10 of 12 shop number words right (Whisper tiny/base: 3-4), ~0.2 s per clip on a laptop,
  ~1.7 s per clip at 6x CPU throttle, ~53 s first load at 6x throttle. Report:
  `docs/spike-offline-speech.md`. **Working browser code you can copy:**
  `docs/spike-code/page.html` (how it loads Shruti and transcribes), explained in
  `docs/spike-code/README.md`. `shruti-onnx` is not installed yet: `npm install` it (or copy
  the minimum you need) and say so in the commit body.
- Shruti writes numbers as **Urdu words** ("پینتالیس سو"), never digits. So C1's Urdu-script
  number words are on the critical path: without them, voice entries have no amount.
- Memory risk: the renderer peaked at ~1.8 GB on a Mac. Load the model only when the user
  first presses the mic (not on page load), in the worker, and release nothing you still need.
- Threads: a static site cannot be cross-origin isolated by default, so run
  `onnxruntime-web` with `numThreads = 1` unless `self.crossOriginIsolated` is true.
- The UI already calls these stubs: `listEntries`, `subscribe`, `addEntry`, `updateEntry`,
  `deleteEntry`, `clearAll`, `summarizeDay`, `weekReport`, `creditBalances`,
  `parseUtterance`, `startRecording`, `stopRecording`, `subscribeLevel`, `loadModel`,
  `getModelState`, `subscribeModelState`, `transcribe`, `SAMPLES`, `loadSampleAudio`,
  `getDeviceStats`, `registerServiceWorker`. Keep them all.
- **Contract change (Raja approved, 02:05):** `addEntry(input, options?)` now takes an optional
  `AddEntryOptions` (`{ createdAt?: number }`, in `types.ts`). Store `options.createdAt`,
  clamped to `Date.now()` at most; default `Date.now()`. The stub in `store.ts` already does
  this; keep that behaviour in your IndexedDB version and add a test for it. Log it in
  `docs/CORE-NOTES.md`. The UI uses it only to seed a demo week labelled as demo.
- Demo data: when your store replaces the stub, start **empty**. The UI has a "Try a sample"
  button that adds entries with `source: "sample"` through `addEntry`; you do not seed anything.

## 1. The product in one minute
**Bolta Khata** ("the talking ledger"): a web app for small Pakistani shopkeepers and home
sellers (cloth, crochet, market stalls) who keep no written records. The shopkeeper holds a
button and says in Urdu, for example:

> "Teen suit beche, paintaalees sau ke" — "Sold three suits, for four thousand five hundred"

The app turns speech into text **on the device** (no internet, no API, no cost), a parser turns
the text into a ledger entry (sale, 3 suits, Rs 4,500), the shopkeeper confirms it on a card,
and it is saved on the phone. A dashboard shows money in, money out, what is left, profit,
best sellers and who owes credit (udhaar).

Event: Venturethon at GIKI, theme "AI for the Next Billion". Judges use the demo at our table.
**It must work first try, fully offline.** Every number we show judges must be real and measured.

## 2. Architecture
```
hold button -> recorder (16 kHz mono Float32Array)
            -> speech engine in a Web Worker (on-device ONNX model) -> Urdu text
            -> parseUtterance(text) -> ParseResult (fields + missing)
            -> UI confirm card (user fixes anything) -> store.addEntry
            -> ledger.summarizeDay / weekReport -> dashboard
```
- Next.js 16 App Router, TypeScript, **static export** (`output: "export"`): no server, no API
  routes, no keys. Everything runs in the browser.
- Next.js 16 has breaking changes from older versions: before writing Next-specific code, read
  the guide in `node_modules/next/dist/docs/`. You mostly write plain TypeScript in `src/lib`,
  so this rarely matters.
- Two routes: `/` is the showcase (presentation page, Claude), `/app` is the real app (Claude).
  `/app` must stay light: first-load JS under ~150 KB. Load the speech model lazily in a worker.

## 3. What you own (write only here)
| Path | What |
|---|---|
| `src/lib/parser/` | `index.ts` (exports `parseUtterance`), plus your own `numbers.ts`, `lexicon.ts` |
| `src/lib/store.ts` | IndexedDB storage via `idb` |
| `src/lib/ledger.ts` | Pure money maths |
| `src/lib/speech/recorder.ts` | Microphone capture |
| `src/lib/speech/engine.ts` + `src/lib/speech/speech.worker.ts` | On-device speech-to-text |
| `src/lib/device-meter.ts` | Real measured numbers for the "on this device" panel |
| `src/lib/samples.ts`, `public/samples/**` | Demo audio clips |
| `src/lib/offline.ts`, `public/sw.js` | Service worker |
| `public/models/**` | Model files, if served from our own origin |
| `tests/**` | Vitest tests |
| `docs/CORE-NOTES.md` | Your notes to Claude and Raja (create it) |

**Never edit:** `src/app/**`, `src/components/**`, `src/content/**`, `src/hooks/**`,
`src/lib/types.ts`, styles, config files, README, AGENTS, SPEC, HANDOFF. If you need a change
there, write it in `docs/CORE-NOTES.md` under "Requests to Claude" and tell Raja.

## 4. Contracts (do not break)
- `src/lib/types.ts` defines every shared type. Read it first. It is frozen; ask before changing.
- Each module in section 3 already exists as a **working stub** with the final exported
  function names and signatures. The UI is being built against these stubs right now.
  **Replace the insides; keep every export name, parameter and return type exactly.**
  You may add new exports and new internal files.
- If a signature truly must change: write the proposal in `docs/CORE-NOTES.md`, tell Raja,
  wait for the OK.

## 5. Your chunks, in order
Each chunk: build, `npm test` and `npm run build` pass, commit, push `core`.

### C1 — Parser (start now; needed by 02:30 PKT)
`parseUtterance(text: string): ParseResult` in `src/lib/parser/`.
- Input comes from the speech model in **Urdu script** (numbers as Urdu words, e.g.
  "تین سوٹ بیچے، پینتالیس سو کے"), and from typing in **Roman Urdu** ("teen suit beche
  paintaalees sau ke") or with digits ("3 suit 4500"). Support all three.
- Numbers: 1-99 as words (Urdu has irregular words for each: ek, do, teen ... ninyaanve /
  ایک، دو، تین ... ننانوے), plus sau (100), hazaar (1,000), lakh (100,000), and the
  fractions dedh (1.5x), dhai (2.5x), saade/saarhe X (X+0.5), paune X (X-0.25), sava X
  (X+0.25). "paintaalees sau" = 4,500. "saarhe teen hazaar" = 3,500. "do hazaar teen sau" = 2,300.
  Accept common spelling variants (hazar/hazaar, saade/saarhe, dhai/dhaai) and digits.
- Type from action words: sale (becha, beche, bechi, bika / بیچا، بیچے، بیچی، بکا), purchase
  (khareeda, khareede, liya, mangwaya / خریدا), expense (kharcha, kiraya, bill, bijli, diya for
  bills / خرچہ، کرایہ، بل، بجلی), credit_given (udhaar diya, udhaar pe / ادھار دیا),
  credit_received (wapas, wapis, paise diye wapas, ada kiye / واپس، ادا).
- Item: the noun before or after the quantity (suit, dupatta, kapra, cheeni, topi, crochet
  bag); normalise plural forms (dupatte -> dupatta, topiyan -> topi). Keep a small lexicon of
  common shop items in both scripts; unknown nouns still pass through as the item text.
- Units: kilo/kg, meter/gaz, darjan (dozen = 12 pieces), litre; null for pieces.
- Party: a name before "ko" / "ne" (Ahmed ko, Ahmed ne / احمد کو، احمد نے) for credit entries.
- unitPrice vs total: "dedh sau ki ek" / "X ka ek" = unit price, total = qty x unitPrice;
  otherwise the amount is the total and unitPrice = total / qty when qty is known.
- **Never guess a required field.** `type` and `total` are required; anything not found goes in
  `missing` with value null; `confidence` lower when guessing. The UI asks the user.
- Record parse time: `recordTiming("parse", ms)` from `src/lib/device-meter.ts`.
- Tests in `tests/parser.test.ts`: all 10 sentences in `docs/test-sentences.md` (Roman Urdu),
  the same 10 in Urdu script (write them yourself), digit forms, and edge cases (empty string,
  only a number, unknown words, no number). Target: all 10 correct in both scripts.

### C2 — Store and ledger (by 03:10)
- `src/lib/store.ts`: IndexedDB with `idb` (installed). DB `bolta-khata`, store `entries`
  (keyPath `id`), index on `createdAt`. Same signatures as the stub, including the optional
  `options.createdAt` on `addEntry` (clamp to now). `subscribe` must fire after
  every add/update/delete/clear. Remove the stub's demo entries: the UI seeds demo data itself
  when asked, labelled as demo.
- `src/lib/ledger.ts`: pure functions. Money in = sale + credit_received. Money out = purchase +
  expense. credit_given is shown separately, not as money out. Profit for a sale = total minus
  qty x the latest purchase unitPrice of the same item before that sale; null if no cost known.
  `weekReport` fills `topItems` (by revenue, max 5) and `credit` (largest owed first).
- Tests: `tests/ledger.test.ts` (sums, profit with and without known cost, credit balances),
  `tests/store.test.ts` using `fake-indexeddb` (installed as a dev dependency).

### C3 — Speech on the device (by 03:10; the riskiest part)
- Use **Shruti Urdu** (decided; see section 0). Copy the loading and transcribe pattern from
  `docs/spike-code/page.html`. Download the model files into `public/models/` with a script
  (like `docs/spike-code/dl.sh`); if they are under 90 MB, commit them so the deployed site
  serves them from our own origin.
- `recorder.ts`: `getUserMedia` mono, resample to 16 kHz Float32Array. On refusal throw an
  Error with `name = "NotAllowedError"`. `subscribeLevel` gives a 0..1 input level ~12x/s.
- `engine.ts`: runs the model in `speech.worker.ts` (create with
  `new Worker(new URL("./speech.worker.ts", import.meta.url), { type: "module" })`).
  `loadModel()` reports progress through `subscribeModelState`. Model and WASM files must come
  from our own origin (`public/models/`, `public/ort/` or similar) so it works offline and the
  service worker can cache them. `transcribe()` calls `recordTiming("transcribe", ms)`.
- Done when: on `/app`, holding the button and saying test sentence 01 gives a correct confirm
  card with the network off (after the first load).
- If it cannot work by 03:10, say so in `docs/CORE-NOTES.md` immediately; the demo falls back
  to "Type instead" plus samples.

### C4 — Offline, device meter, samples (by 03:45)
- `public/sw.js`: cache-first for the app shell (`/app`, its JS/CSS, fonts), `/samples/*`,
  model and WASM files; versioned cache name; old caches deleted on activate.
  `offline.ts` registers it in production only, resolves true when caches are ready.
- `device-meter.ts`: real values only. Model MB from the actual files, heap from
  `performance.memory` when the browser has it, otherwise null; last transcribe and parse ms;
  online; offlineReady.
- Samples: record or generate 3-5 short clips of the test sentences into `public/samples/`
  (16 kHz mono WAV, small). `expectedText` = what the model actually outputs for that clip.
  `loadSampleAudio` decodes a clip to 16 kHz Float32Array. Clips are labelled demo in the UI.
- Measure and write in `docs/CORE-NOTES.md`: model size, load time, ms per clip at normal speed
  and with 6x CPU throttle in Chrome DevTools, heap MB. Claude puts these real numbers on the
  showcase page.

## 6. Git rules
- Setup: `git clone git@github.com:askkashir/venturethon-giki-2026.git`, `cd` into it,
  `git checkout core`, `npm install`, `npm test`, `npm run dev` (open http://localhost:3000/app).
- Work only on `core`. Before every push: `npm test` and `npm run build` pass.
- Commit per chunk, Conventional Commits with scope core, subject under 72 chars, body says why:
  `feat(core): parse Urdu and Roman Urdu sentences into entries`.
  Never "update" or "fix stuff". Never claim in a commit what is not in it.
- Push: `git push origin core`.
- Sync points 02:30, 03:10, 03:45 PKT: `git fetch origin && git merge origin/main` into `core`
  (you get Claude's UI), fix conflicts only in your own files, test, push.
  Claude merges `core` into `main` at the same times.
- Never commit `.env*`, keys, large debug files, or `node_modules`. A model file over 90 MB
  must not be committed (GitHub limit 100 MB); tell Raja instead.

## 7. Quality bar
- TypeScript strict, no `any` unless unavoidable. Short comments only where logic is not obvious.
- No `console.log` left in. Errors are thrown as `Error` with a clear message; the UI shows them.
- Treat transcripts as untrusted text (never `eval`, never inject as HTML).
- Keep `/app` light: heavy code (ONNX runtime, model) only inside the worker.
- Never write a number in docs or UI data that you did not measure.

## 8. When you are blocked
Write the problem in `docs/CORE-NOTES.md`, push, and tell Raja in one line. Do not edit
Claude's files to unblock yourself.
