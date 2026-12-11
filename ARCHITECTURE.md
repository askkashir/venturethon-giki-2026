# Architecture

Bolta Khata is a static website. Everything runs in the browser. There is no server, no API
and no key.

The parser, speech worker, IndexedDB store, offline caching and POS screens are implemented.
Production Chrome checks cover live updates across tabs, markup suggestions, actual sale profit/loss,
weighted restocks, expense/credit questions and offline reload. Phone and real-speaker testing remain outstanding.

## Data flow
```
hold button
  -> recorder            16 kHz mono audio (Float32Array)
  -> speech engine       Web Worker, Shruti Urdu ONNX model via onnxruntime-web -> Urdu text
  -> parseUtterance      rule-based parser -> ParseResult (fields, missing fields, confidence)
  -> confirm card        user fixes anything wrong
  -> store.addEntry      IndexedDB on the device
  -> ledger functions    day summary, week report, credit balances
  -> Today and Hisaab screens
```
"Type instead" and "Try a sample" join the flow at different points. Typed text goes straight
to `parseUtterance`. A sample plays a recorded clip through the speech engine, or uses its
stored text if the model is not ready. Samples are saved with `source: "sample"` and labelled
as demo data.

## Modules
| Module | Role | Main exports |
|---|---|---|
| `src/lib/types.ts` | Shared data types. The contract between UI and core | `Entry`, `ParseResult`, `DaySummary`, `WeekReport`, `DeviceStats`, `ModelLoadState`, `Sample` |
| `src/lib/parser/` | Urdu script, Roman Urdu or digits to a ledger entry. Number words, action words, units, names. Never guesses a missing amount | `parseUtterance` |
| `src/lib/store.ts` | Entries in IndexedDB (database `bolta-khata`, store `entries`) | `listEntries`, `addEntry`, `updateEntry`, `deleteEntry`, `clearAll`, `subscribe` |
| `src/lib/ledger.ts` | Pure money maths | `summarizeDay`, `weekReport`, `creditBalances` |
| `src/lib/speech/recorder.ts` | Microphone capture, resampled to 16 kHz | `startRecording`, `stopRecording`, `subscribeLevel` |
| `src/lib/speech/engine.ts` and `speech.worker.ts` | Loads the model and transcribes, inside a Web Worker | `loadModel`, `transcribe`, `getModelState`, `subscribeModelState` |
| `src/lib/device-meter.ts` | Real measured numbers for the "on this device" panel. Unknown is null | `getDeviceStats`, `recordTiming` |
| `src/lib/samples.ts`, `public/samples/` | Demo audio clips and their expected text | `SAMPLES`, `loadSampleAudio` |
| `src/lib/offline.ts`, `public/sw.js` | Service worker registration and caching | `registerServiceWorker` |
| `src/content/` | Every UI string in Urdu and English | strings dictionary |
| `src/hooks/` | React hooks over the lib (entries, language, online state, speaking) | `useEntries`, `useLang`, `useOnline`, `useSpeak` |
| `src/components/app/` | The app screens: Today, entries, report, confirm sheet, speak dock | |
| `src/components/showcase/` | The presentation page at `/` | |

Money rules (in `ledger.ts`): money in is sales plus credit received. Money out is purchases
plus expenses. Credit given (udhaar) is shown separately and is not money out. Profit for a sale
is its total minus quantity times the weighted inventory cost saved when that sale was recorded.
Later restocks do not rewrite this snapshot. Legacy sales without snapshots retain the historical purchase-cost fallback.
Unknown profit stays null. Cash left (money in minus money out) is a separate metric.

Product edits and priced deliveries use `saveProduct` in one IndexedDB transaction. Restocks average
remaining inventory value with the new delivery; the inventory-only form does not create a ledger payment.
`costing.ts` distinguishes markup on cost from margin on revenue. Default markup is stored locally. Saving it atomically reprices all products with a known cost;
products without cost are skipped. Individual product forms also offer an explicit price suggestion. Below-cost sales are warned and allowed.
Store subscriptions publish only after commit, use BroadcastChannel across tabs, and catch up on focus.
UI subscriptions reject stale async reads; open product forms follow live values while preserving dirty fields.

## Two routes, kept apart
- `/` is the showcase. It is the only route that imports GSAP and Lenis.
- `/app` is the real app. It stays light and loads the speech model only in the worker, only
  after the first press of the mic.

## Who owns which files
Two coding agents build in parallel. The contract is `src/lib/types.ts` plus the exported
function signatures.

| Agent | Branch | Owns |
|---|---|---|
| Claude | `main` | `src/app/**`, `src/components/**`, `src/content/**`, `src/hooks/**`, `src/lib/types.ts`, styles, config, README, ARCHITECTURE, AGENTS, HANDOFF, `docs/SPEC.md`, `docs/SUBMISSION.md`, `docs/CODEX*.md` |
| Codex | `core` | `src/lib/**` except `types.ts`, `public/sw.js`, `public/samples/**`, `public/models/**`, `tests/**`, `docs/CORE-NOTES.md` |

Changing the contract needs a note in `docs/CORE-NOTES.md` and Raja's approval. Codex pushes
`core` after each chunk. Claude tests it and merges it into `main`.

Raja subsequently authorized Codex to finish the remaining UI while Claude was near its usage limit.
That takeover is recorded in HANDOFF.md; the changes are pushed to both branches after verification.

## Offline strategy
- The service worker caches the app shell, fonts, samples, the model files and the wasm files.
  It uses cache-first, with a versioned cache name. Old caches are deleted on activate.
- The model and wasm files are served from our own origin, not a CDN, so they can be cached.
- The first visit needs internet (app files plus the voice files, about 47 MB: a 32 MB model
  and 15 MB of onnxruntime-web wasm). After that, the app opens and records entries with no network.
- Offline is a normal state in the UI, not an error.
- Fallbacks: if the mic or model fails, "Type instead" works. If nothing else works, "Try a
  sample" works.

## Privacy
- Entries live only in IndexedDB on the device. Nothing is uploaded.
- There are no accounts, no analytics and no server routes. No secret ships to the browser.
- **Clear my data** in the report screen wipes the ledger, for shared phones.
- Transcripts are treated as untrusted text. The parser never evaluates them. The UI shows
  them as text, never as HTML.

## Why no server
- It is the only way to work with no internet.
- No server means no cost per use and no data to protect.
- Static files deploy anywhere and can be opened from a QR code.
- The cost is that the phone does the work, so memory on budget phones is the main risk.
  The speech test measured about 1.8 GB for the browser tab on a Mac and has not been repeated
  on a 2-3 GB phone. See [docs/spike-offline-speech.md](docs/spike-offline-speech.md).

## Why Shruti Urdu
In our test it was the only small model that heard Urdu number words well: numbers right in 10
of 12 shop sentences, against 3 to 4 of 12 for Whisper tiny and base. It is 32 MB, and about 0.20
s for a 2.6 s clip on a laptop. It writes numbers as Urdu words, so the parser has an Urdu
number-words step. The test used a computer voice for the shop sentences, so real voices are
untested.
