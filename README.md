# Bolta Khata: speak, and the ledger writes itself

Built at Venturethon (GIKI), theme "AI for the Next Billion", 12 Dec 2026.

Bolta Khata is a voice ledger for small shopkeepers in Pakistan. You hold a button and say in
Urdu what you sold, bought, spent or gave on credit, for example "teen suit beche, paintaalees
sau ke". The app writes it as a ledger entry, you check it on a card, and it is saved on your
phone. A report shows money in, money out, what is left and who owes you. The design goal is
that it works with no internet, no account and no typing.

Repository: [askkashir/venturethon-giki-2026](https://github.com/askkashir/venturethon-giki-2026). A public deployment URL is not recorded here yet.

## Status (read this first)
The browser speech engine, offline storage and POS screens are implemented. The command layer is deterministic and runs locally; no LLM or cloud AI is used.

| Part | Status |
|---|---|
| Urdu/English POS screens, product editing and pricing settings | Built and tested in mobile-size Chrome |
| Shruti Urdu speech in a Web Worker | Working; existing model unchanged |
| Urdu script, Roman Urdu and digit parser | Tested, with safe incomplete/refusal states |
| IndexedDB ledger and live inventory | Atomic writes, updates across tabs |
| Weighted purchase costs and sale profit/loss | Implemented, including immutable cost for new sales |
| Offline service worker and three synthetic audio samples | Production offline reload and actual inference verified |

Current verification and limitations are in [HANDOFF.md](HANDOFF.md) and [docs/CORE-NOTES.md](docs/CORE-NOTES.md). Physical-phone and real shopkeeper speech testing remain outstanding.

## Screenshots
| Showcase `/` (desktop) | The app `/app` (phone width) |
|---|---|
| ![Showcase page with the sample entry card](docs/screenshots/showcase-desktop.png) | ![Bolta Khata app on a phone-sized screen](docs/screenshots/app-phone.png) |

Captured from the static build with headless Chrome (`docs/screenshots/`). The screenshots show the empty
Today screen and the showcase; the sample-sentence flow was tested by hand in the browser, not captured.

## Who it is for
Small shopkeepers and home sellers in Pakistan: cloth shops, market stalls, women who sell
crochet or stitched suits from home. Many keep no written records, or note only credit
(udhaar), so they cannot say how much they earned this week.

## Barriers it removes
- **Language and literacy:** you speak Urdu instead of typing. English UI is the default and
  Urdu is one tap away.
- **Connectivity:** the speech model runs on the phone, so a sale can be recorded with no
  internet after the first load.
- **Affordability:** a web page. No install, no sign-up, no subscription. After the one-time
  voice download (about 47 MB: 32 MB model plus 15 MB speech engine) each entry costs Rs 0.
- **Digital literacy:** one big button, then one card with "Theek hai" or "Dobara".

## Try it
- `/` is the showcase page for judges: the story, and the real measured numbers.
- `/app` is the app. Start there.
- **Not an Urdu speaker?** Tap **Try a sample**. It plays a pre-recorded sentence through the
  same steps (speech to text, parse, confirm card). Samples and the demo week are labelled as
  demo data in the app.
- **Mic not working?** Tap **Type instead**.
- **Products → Pricing settings:** set a default markup on cost. Saving 20% updates products with a known cost: a cost of 400 becomes a selling price of 480. Products without a recorded cost keep their price. Actual sales show profit, percentage on cost and sales margin. Selling below cost shows a warning and remains allowed.
- **Restocking:** enter the delivery quantity and its unit cost to average it with remaining stock. This updates inventory only; use a purchase entry instead when recording payment too. New sales retain their original cost even after later restocks.

## How it works
1. Hold the button. The browser records the microphone as 16 kHz mono audio.
2. The audio goes to a Web Worker that runs the Shruti Urdu speech model (ONNX) through
   `onnxruntime-web`. The model is downloaded once and then cached.
3. A rule-based TypeScript parser turns the Urdu text into a ledger entry. It knows Urdu number
   words ("paintaalees sau" = 4,500), action words (becha, khareeda, kiraya, udhaar, wapas),
   units and names. It never guesses a missing amount: it asks.
4. A confirm card shows what was understood. You fix anything wrong, then tap **Theek hai**.
5. The entry is saved in IndexedDB on the phone. Totals are worked out from the saved entries.
6. A service worker caches the app so it opens with no internet.

More detail: [ARCHITECTURE.md](ARCHITECTURE.md).

## Install and run (step by step)
You need Node.js 20 or newer (it includes npm). Check with `node -v`.

1. Get the code:
   ```bash
   git clone https://github.com/askkashir/venturethon-giki-2026.git
   cd venturethon-giki-2026
   ```
2. Install the packages (one time, about a minute):
   ```bash
   npm install
   ```
3. Start the development server and open the app:
   ```bash
   npm run dev
   ```
   Then open http://localhost:3000/app in Chrome. Press Ctrl+C in the terminal to stop it.
4. Check that everything passes:
   ```bash
   npm test
   npm run build
   ```
   `npm run build` writes the static site to `out/`. Serve that folder with any static file server to test
   the offline behaviour; the app has no server of its own.

Secrets: the project has no API keys and no `.env` file is needed. `.env*` is never committed.

## Run it locally (short form)
Needs Node 20 or newer and npm.

```bash
npm install
npm run dev      # http://localhost:3000 (showcase) and http://localhost:3000/app
npm test         # unit tests
npm run build    # static export into out/
```

`npm run build` writes plain static files to `out/`. There is no server to run.

## Security and privacy
A manual, medium-depth security review was done using the guidance of the Cloudflare `security-audit` skill.
It is not a penetration test. The full report is in [docs/SECURITY-AUDIT.md](docs/SECURITY-AUDIT.md).

- **Data stays on the device.** Entries are stored in the browser's IndexedDB. They are plain text on the device,
  not encrypted; anyone with the unlocked phone can read them. "Clear my data" removes them.
- **No keys, no server, no sign-in.** Nothing secret ships to the browser.
- **Amount ceiling:** no single entry or price may exceed Rs 1 crore. The check runs in the store, so typed
  and spoken entries are both covered (SA-01).
- **Text and recording limits:** text over 300 characters is refused before parsing, and recordings keep at most
  30 seconds, so a stuck button cannot freeze the phone (SA-02, SA-05).
- **Security headers:** `vercel.json` sets a Content-Security-Policy, `nosniff`, no referrer and no framing
  (SA-03). Limit: `script-src` allows inline scripts because the Next.js static export needs them.
- **Offline cache is narrow:** only the app shell, the model, the samples and static assets are cached (SA-04).
- Text from the microphone is shown as text, never as HTML.

## Tech stack
| Part | Choice |
|---|---|
| App | Next.js (App Router) + TypeScript, static export |
| Styling | Tailwind CSS v4 with CSS variables |
| Speech to text | Shruti Urdu ONNX model, `onnxruntime-web`, in a Web Worker |
| Understanding the sentence | Rule-based TypeScript parser |
| Storage | IndexedDB through `idb` |
| Offline | Hand-written service worker |
| Showcase page only | GSAP and Lenis (not loaded by `/app`) |
| Tests | Vitest |
| Hosting | Vercel (static files) |

## What we measured, and what we did not
From our speech test ([docs/spike-offline-speech.md](docs/spike-offline-speech.md)), run on an
8-core Apple-silicon Mac in Chrome:
- Voice download: 47 MB in total (32 MB model, 15 MB onnxruntime-web wasm), measured by Codex.
- Speed: about 0.20 s for a 2.6 s clip. With the CPU slowed 6 times, about 1.7 s for the same
  clip. First load at 6 times slowed took 53 s.
- Accuracy: numbers were heard right in 10 of 12 shop sentences.

## Honest limits
- **Memory on a 2-3 GB phone is not proven.** The browser tab used about 1.8 GB on the Mac.
  That may be too much for a budget phone. We have not tested on one.
- The shop sentences in the test were spoken by a computer voice, not by real shopkeepers.
  Real voices, phone microphones, noise and accents are untested.
- The model gets words wrong. In the test, "dedh" (1.5) was heard as another word and "Ahmed"
  as another name. That is why every entry goes through a confirm card.
- Speech is Urdu only. The model's output has numbers as words, so the parser must convert them.
- Multi-threading may be unavailable on a static host, so the model may run on one thread.
- No cloud backup. If you clear browser data or lose the phone, the ledger is gone.

## Credits
- **Shruti Urdu** speech model, Apache-2.0.
- **ONNX Runtime Web** (`onnxruntime-web`).
- Noto Nastaliq Urdu font.
- Libraries: Next.js, React, Tailwind CSS, `idb`, GSAP, Lenis, Vitest.

## Docs
- [ARCHITECTURE.md](ARCHITECTURE.md): modules, data flow, privacy
- [docs/SPEC.md](docs/SPEC.md): what we are building and why
- [docs/spike-offline-speech.md](docs/spike-offline-speech.md): the speech model test
- [docs/SUBMISSION.md](docs/SUBMISSION.md): Devpost text and station card
- [AGENTS.md](AGENTS.md), [docs/CODEX.md](docs/CODEX.md): rules for the two coding agents
- [HANDOFF.md](HANDOFF.md): current status
