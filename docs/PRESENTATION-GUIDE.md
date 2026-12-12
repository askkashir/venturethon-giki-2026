# Bolta Khata: full guide for the presentation

Live app: https://bolta-khata.vercel.app (app at `/app`, showcase at `/`).
Repo: https://github.com/askkashir/venturethon-giki-2026

This guide covers what the product is, what technology it uses, how to use it, what is still weak,
and how to present it. Claims are marked **verified** (we tested it), **measured** (we have a number),
or **not yet** (we have not tested it). Only say what is verified or measured.

---

## Part 1: The product in plain English

**What it is.** A notebook for a shop, but you talk to it. A shopkeeper holds one big button, says in Urdu
"teen suit beche, paintaalees sau ke" (sold three suits, for 4,500), and the phone writes it down and adds
it up. It works with no internet, no account and no typing.

**Who it is for.** Cloth shops, market stalls, and women who sell crochet or stitched suits from home.
Many of them keep no written records, or only note credit (udhaar), so they cannot say what they earned
this week.

**What it removes (the four barriers).**
| Barrier | How the app removes it |
|---|---|
| Language and literacy | You speak Urdu. No typing. English UI by default, Urdu one tap away. |
| Connectivity | The speech model runs on the phone. After the first load, sales work offline. |
| Affordability | A web page. No install, no sign-up. Each entry costs Rs 0 after a one-time voice download (about 47 MB). |
| Digital literacy | One big button, then one card with "Theek hai" (OK) or "Dobara" (again). |

**The one-line pitch.** "Hold a button, say what you sold, and the phone keeps the khata, even with no internet."

---

## Part 2: How one sale travels through the app (non-technical)

1. **Hold the button and speak.** The phone records your voice.
2. **The phone listens.** A speech model that lives on the phone turns the voice into Urdu text.
3. **The phone understands.** A set of rules (not an AI chatbot) finds the action (sold, bought, spent, credit),
   the item, the quantity and the amount. It knows Urdu number words ("paintaalees sau" = 4,500). If the amount
   is missing, it asks instead of guessing.
4. **The shopkeeper checks.** A card shows what was understood. Tap "Theek hai" to save, or fix it.
5. **It is saved on the phone.** Totals (money in, money out, what is left) are worked out from saved entries.

---

## Part 3: Technology used, and why

| Part | What it is (plain) | Why we chose it |
|---|---|---|
| Next.js + React + TypeScript | The framework that builds the web pages | Fast to build; compiles into plain files with no server |
| Static export | The app is just files (HTML, JavaScript) | Nothing secret on a server; works offline; cheap to host |
| Vercel | Where the files are hosted | Free tier, one command to deploy, a public link for judges |
| Tailwind CSS v4 | Styling tool with shared colour and size values | Consistent look with less code |
| Shruti Urdu model (ONNX) | Speech-to-text model, 32 MB, Apache-2.0 licence | Small, accurate on Urdu number words in our test, runs offline |
| ONNX Runtime Web | Runs the model inside the browser | Needed to run the model without a server |
| Web Worker | A background thread in the browser | Speech work does not freeze the screen |
| Rule-based parser (TypeScript) | Reads the Urdu text and finds the entry | Fast, offline, testable, and it never invents a number |
| IndexedDB (through `idb`) | The browser's built-in storage on the phone | Private; no accounts; works offline |
| Service worker (`public/sw.js`) | A helper that caches the app for offline use | Opens with no internet (**see the warning in Part 5**) |
| GSAP + Lenis | Animation and smooth scrolling | Used only on the showcase page `/`, so the app stays light |
| Vitest | Automated tests | 269 tests pass; proves the parser and ledger logic |
| Vite (build step for the worker) | Builds the speech worker file | Fixes a build bug (see Part 4) |

**What we do NOT use:** no cloud AI, no Claude or GPT inside the product, no database server, no login, no API keys.
Say this clearly. It is a strength for offline and privacy, and it is a common point of confusion for judges.

---

## Part 4: Technical architecture (for judges who ask)

```
Phone browser (everything runs here)
 ├─ /app  (the shopkeeper's app)
 │   ├─ Hold-to-speak button ──► microphone (16 kHz mono)
 │   │                           │
 │   │                           ▼
 │   ├─ Speech Web Worker  /workers/speech.worker.js
 │   │     ├─ Shruti Urdu model  /models/shruti-ur/   (encoder, decoder, frontend; 32 MB, cached)
 │   │     └─ ONNX Runtime       /models/ort/          (runs the model)
 │   │                           │ Urdu text
 │   ▼                           ▼
 │   Parser (src/lib/parser/)  ── rules: numbers, action words, units, names
 │   │
 │   ▼
 │   Confirm card ── "Theek hai" ──► Store (src/lib/store.ts) ──► IndexedDB on the phone
 │                                         │
 │                                         ▼
 │                                  Totals, profit, report (src/lib/ledger.ts)
 └─ Service worker (public/sw.js) caches the shell, model and samples for offline use

Hosting: Vercel serves only static files. No server code, no keys.
Security headers: vercel.json (Content-Security-Policy, nosniff, no referrer, no framing).
```

**Where things live (for a code walk-through).**
| Path | What is there |
|---|---|
| `src/app/` | Pages: `/` (showcase), `/app` (the app) |
| `src/components/app/` | Screens: Today, Entries, Products, Report, the speak button, the confirm card |
| `src/components/showcase/` | The showcase page |
| `src/hooks/useSpeak.ts` | Hold-to-speak logic: record, transcribe, parse, confirm |
| `src/lib/speech/` | Recording, model loading, the worker source (`speech.worker.ts`), the model code in `vendor/` |
| `src/lib/parser/` | The Urdu/Roman Urdu understanding rules |
| `src/lib/store.ts`, `ledger.ts` | Saving entries, totals, profit |
| `src/lib/offline.ts`, `public/sw.js` | Offline caching |
| `src/content/` | All Urdu and English text in one place |
| `scripts/build-speech-worker.mjs` | Builds the speech worker file (see the fix below) |
| `tests/` | Automated tests |
| `docs/` | Spec, speech test, security audit, this guide |

**The mobile hold-to-speak bug we fixed (for technical questions).** The build tool wrote the speech worker
with a broken file path (missing `/_next/`), so the browser could not load it on phones. The fix: a separate
build step writes a small worker file to `/workers/speech.worker.js`, and the ONNX runtime is loaded from
`/models/ort/`. The worker is about 11 KB instead of 39.7 MB, because the runtime is no longer copied into it.

---

## Part 5: Status today (honest)

| Item | Status |
|---|---|
| Live site loads and the app screens work | **Verified** on the live site |
| Speech worker and runtime files are served | **Verified** (200 responses on live) |
| Hold-to-speak actually records and transcribes on a phone | **Not yet**: the browser pane blocks the mic, and no phone test yet |
| Speech accuracy on real shopkeepers | **Not yet**: test sentences were spoken by a computer voice |
| Offline mode (service worker) | **Broken on live right now.** The console shows "An unknown error occurred when fetching the script" for `/sw.js`. README says offline was verified; that was tested locally, not on the live site. Must fix or change the claim before the pitch. |
| Memory on a 2-3 GB phone | **Not proven.** Our Mac test used about 1.8 GB for the browser tab. |
| Parser and totals | **Verified** by 269 automated tests |
| Security review | Done (manual, medium depth), report in `docs/SECURITY-AUDIT.md`. Not a penetration test. |

Uncommitted work right now: speech fix, build script, favicon, `.gitignore`, `docs/PPT-BRIEF.md`, this guide.
Nothing is committed or pushed to GitHub yet beyond what was there before.

---

## Part 6: How to use it (for the judge at the table, 60 seconds)

1. Open https://bolta-khata.vercel.app on your own phone (or scan the QR code once we add it).
2. Tap **Use the system** to open the app.
3. **Not an Urdu speaker?** Tap **Try a sample**. The app plays a recorded sentence and walks through the flow.
   Samples are labelled as demo data.
4. **Want to speak?** Hold the big button, say "teen suit beche, paintaalees sau ke", release.
5. Check the confirm card. Tap **Theek hai**. The entry appears in Today, and the totals update.
6. **Mic not working?** Tap **Type instead**.
7. Products → Pricing settings: set a default markup (for example 20% on cost).

---

## Part 7: How to make it better before the freeze (04:45)

Ordered by importance. Each item says who does it.

| # | Change | Why | Who | Time |
|---|---|---|---|---|
| 1 | **Fix the service worker on the live site** (`/sw.js` fails to register) | Offline is a main claim. A failing console error will be seen by judges who open DevTools. | Codex owns `public/sw.js`; Claude checks the live page | 20-30 min |
| 2 | **Test hold-to-speak on a real Android phone** (budget model if possible) | The only proof the core flow works on the device judges will use | Raja (a phone), Claude drives the test checklist | 15 min |
| 3 | **Record 10 real sentences** by a real shopkeeper or a friend, on a phone | Synthetic voice is not a fair test. Adds a real accuracy number. | Raja | 20 min |
| 4 | **Decide the commit plan**: gitignore `public/workers/`, commit `public/models/ort/` and the speech fix, add a note to `docs/CORE-NOTES.md` | The live site is built from files that are not in GitHub yet. A fresh clone would not work. | Raja decides; Claude commits when he says yes | 10 min |
| 5 | **Update the old facts** in `docs/PPT-BRIEF.md` and README: the public URL is now live; say the phone test status | The deck teammate will otherwise say "no deployment yet" | Claude | 5 min |
| 6 | **Add the QR code** to the showcase page (points to `/app`) | SPEC asks for it; judges scan and try on their own phone | Claude | 10 min |
| 7 | **Take the missing screenshots**: confirm card, one saved entry, sample flow | Deck and README need them; the brief says they are still missing | Raja or Claude with the browser | 10 min |
| 8 | **Show progress while the model loads** (first load is about 32 MB and can take 8 s on a fast Mac, 53 s at 6x slow CPU) | A judge who presses the button during the download sees nothing happen | Claude (UI) | 20 min |
| 9 | **Pre-warm the model** when `/app` opens, if the phone is on Wi-Fi | Makes the first hold instant | Claude | 15 min |
| 10 | **Run the `qa` walk** on both routes, then on a throttled phone profile | Finds broken flows before judges do | Claude | 30 min |

Items that are good enough as they are: the parser, totals, demo samples, the "Type instead" fallback,
the confirm card. Do not add features now. Feature freeze is 04:45.

---

## Part 8: Slide outline (10 slides)

| # | Slide | Content | Visual |
|---|---|---|---|
| 1 | Title | "Bolta Khata: speak, and the ledger writes itself." Venturethon, AI for the Next Billion. | Brand mark (violet square with paper bars) |
| 2 | The problem | Shopkeepers keep no records, or only note udhaar. They cannot say what they earned. Most are more at ease speaking Urdu than typing. | A khata page with blank columns |
| 3 | Who | Cloth shop, market stall, crochet seller from home. One named person if possible. | Three short portraits or photos (with permission) |
| 4 | The four barriers | Language, connectivity, affordability, digital literacy. One line each, with how we remove it. | 4-quadrant grid |
| 5 | How it works | Hold, speak, understand, confirm, save. Five steps. | Five-step strip with the example sentence |
| 6 | The example | "teen suit beche, paintaalees sau ke" becomes: Sale, Suit, quantity 3, Rs 4,500. | Split sentence → ledger row |
| 7 | Works offline | Speech model on the phone. Show the airplane-mode moment, once the offline fix is verified. | Screenshot of the Today screen |
| 8 | Measured numbers | See Part 9. Always with the caveat next to it. | Simple bar or big numbers |
| 9 | Honest limits | Not tested on a budget phone; computer-voice test; model gets some words wrong, so every entry is confirmed; Urdu only; no cloud backup. | Plain list |
| 10 | Ask and close | Try it now: link + QR code. What we need next: real shopkeeper testing, partners who can pilot it. | QR code |

The showcase page `/` can serve as the live backdrop for slides 1, 4 and 10.

---

## Part 9: Numbers to quote (and the caveat to say with each)

| Number | Source | Caveat to say with it |
|---|---|---|
| Voice download: 47 MB (32 MB model + 15 MB runtime) | Our measurement | One time only; cached after that |
| About 0.20 s to transcribe a 2.6 s clip | Mac, 8 cores, Chrome | A fast laptop, not a budget phone |
| About 1.7 s for the same clip with the CPU slowed 6 times | Simulated slow device | A simulation, not a real phone |
| First load 53 s at 6x slow CPU | Simulated | Only the first time |
| Numbers heard right in 10 of 12 shop sentences | Computer-voiced test sentences | Not real shopkeepers; small sample |
| Browser tab used about 1.8 GB on the Mac | Mac test | A 2-3 GB phone is not proven |
| 269 automated tests pass | `npm test` | Tests the logic, not the phone |

Do not quote the "10 of 12" as an accuracy rate for real users. It is a small test with synthetic voices.

---

## Part 10: Demo script (about 90 seconds, with fallbacks)

1. **Open the link** on the presenter's phone. Say: "Nothing to install. No account."
2. **Speak a sale.** Hold, say "teen suit beche, paintaalees sau ke", release.
   - If it works: point to the confirm card. Tap "Theek hai". Show the total on Today.
   - If the mic fails: tap **Type instead** and type the same sentence. Say "the mic fallback is also a design rule".
   - If the model is still loading: say "the model loads once, then it is on the phone", and tap **Try a sample**.
3. **Show a sample**: tap **Try a sample**. Say "demo data, labelled as demo in the app".
4. **Show the offline claim** only after item 1 in Part 7 is fixed and verified: switch to airplane mode, reload.
5. **Close**: hand the phone to a judge. Say "try it yourself, in Urdu or with Try a sample".

Rehearse the demo on the same phone and network that will be used at the table. Keep a second phone with
the app already open and a backup video (90 seconds) ready. Make the backup video after the freeze.

---

## Part 11: 60-second pitch (spoken)

"Many small shopkeepers in Pakistan keep no record of their sales. Some only write down credit, so they cannot
say what they earned this week. Most are more comfortable speaking Urdu than typing.

Bolta Khata is a notebook you talk to. Hold the button, say what you sold in Urdu, and the phone writes it
down and adds it up. The speech model runs on the phone, so it works with no internet. There is no account,
no install, and no cost per entry after the one-time voice download.

Every entry is shown on a card before it is saved, so a wrong word cannot quietly change the total. We are
honest about what we have tested. We have tested the speech on a laptop and with a slowed-down CPU. We have
not yet tested it on a budget phone or with real shopkeepers. Those are our next two steps.

Try it now on your phone, or tap 'Try a sample'."

---

## Part 12: Questions judges may ask (with honest answers)

| Question | Answer |
|---|---|
| Does it use AI? | Yes, the speech model is an on-device AI. The understanding of the sentence is rule-based, not an LLM, so it does not invent numbers. |
| Why not ChatGPT or Claude? | They need internet and an API key, which costs money per use and breaks offline. |
| What if it hears the wrong number? | The confirm card shows what it heard. The shopkeeper corrects it before saving. |
| Does it work on a cheap phone? | Not proven. We tested on a laptop and slowed its CPU. A budget-phone test is our next step. |
| Where is the data? | On the phone, in the browser's storage. Not encrypted. Clearing browser data deletes it. No cloud backup. |
| Is it secure? | We did a manual review with the Cloudflare security-audit guidance. It is not a penetration test. |
| Does it work in Urdu only? | Speech is Urdu only. The screens have Urdu and English. |
| How does it make money? | Not in the hackathon scope. Possible later: a paid backup or a shop-owner support plan. Do not promise it. |
| How many people use it? | Nobody yet outside the team. Say so. |
| Why 47 MB? | The speech model (32 MB) and its runtime (15 MB). It is downloaded once and cached. |

---

## Part 13: Decisions and manual steps for Raja

1. **Commit plan**: approve committing the speech fix and the ORT file, and gitignoring `public/workers/`.
2. **Phone test**: which phone will be used on the day, and can it be tested before 04:45?
3. **Real speaker**: can you record 10 sentences, or ask a shopkeeper to try it?
4. **Offline claim**: keep the claim in the deck only after the live service worker works.
5. **Deck owner**: the teammate who builds the PPT uses this guide plus `docs/PPT-BRIEF.md` (to be updated).
6. **Backup video**: 90 seconds, after the freeze.
7. **Pending unchanged**: Vercel plugin restart; Vercel and CodeRabbit need `/mcp` sign-in if wanted.
