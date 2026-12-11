# Spec: Bolta Khata ("the talking ledger") — draft for Raja's review

_Written 01:15 PKT. Working name; Raja can rename._

## 1. One line
A shopkeeper holds one button, says in Urdu what they sold or bought, and the app writes it
into a simple ledger and shows today's money in, money out and what's left. All on the
device, with no internet.

## 2. Who, barrier, value
- **Who:** small shopkeepers and home sellers in Pakistan (cloth shops, market stalls,
  women selling crochet from home) who keep no records, or note only credit.
- **Barriers removed:** literacy and language (voice in Urdu, no typing), connectivity
  (speech model runs on the device, no internet), affordability (free web app, no sign-up).
- **Value (one measure):** seconds to record one sale, voice vs typing in a khata app.
  Tested with a real shopkeeper tonight if possible; otherwise labelled estimated.

## 3. Two separate UIs (one codebase)
| | Showcase site `/` | The app `/app` (opens in a new tab) |
|---|---|---|
| For | Judges, the pitch | The shopkeeper |
| Feel | Rich: scroll story, GSAP + Lenis animation | Calm, plain, big, fast. No scroll effects |
| Weight | Can be heavy; loaded only on `/` | Tiny: first-load JS under ~150 KB (the speech model is separate and cached) |
| Skills | premium-web-design (GSAP/Lenis), hallmark direction, impeccable critique | impeccable, apple-design (clarity, touch targets, feedback), unslop pass |

GSAP and Lenis are imported only by the showcase route, so they never reach the app bundle.
Commits for the showcase use the `showcase` scope, e.g. `feat(showcase): ...`, so it is clear
that this part is for presentation, not for end users.

## 4. Showcase site `/` (scroll story, 6 sections)
1. **Hero:** an open khata page. A voice waveform turns into a handwritten Urdu line that
   writes itself. Headline: "Bolo, hisaab likh jayega" (Speak, the ledger writes itself).
   Button: **Use the system** (opens `/app` in a new tab).
2. **The problem:** pinned scroll: cash in → spent on stock → cash in → "how much did I
   earn?" nobody knows.
3. **How it works:** a real sentence "teen suit beche, paintaalees sau ke" splits word by
   word into a ledger row: type Sale, item Suit, quantity 3, total Rs 4,500.
4. **Works offline:** airplane-mode moment, plus the real measured numbers from our speech
   test (model size, memory, seconds per entry, on a 6x slowed CPU to mimic a budget phone).
5. **Who it's for:** three short portraits (cloth shop, market stall, crochet seller).
6. **Why not existing khata apps:** they need typing and track only credit; we need no
   typing and show profit. Then the CTA again with a QR code to the app.

## 5. The app `/app` (3 screens)
**Today (home):**
- Top: three big numbers for today: **Aaya** (money in, green), **Gaya** (money out, red),
  **Bacha** (what's left, ink).
- Middle: today's entries, newest first, each with an icon + label + amount.
- Bottom: one huge **hold to speak** button. Smaller: "Type instead", "Try a sample".

**Confirm (after speaking):**
- A large card: icon and type (Sale / Stock bought / Expense / Credit given / Credit back),
  item, quantity, amount in big numerals, the words we heard in small text.
- Two buttons: **Theek hai** (save) and **Dobara** (redo). Tap any field to fix it.

**Hisaab (report):**
- This week: in, out, left. Items that made the most money. Who owes you (credit list).
- "Clear my data" for shared phones.

**Always visible, small:** a "device meter" chip (model size, memory, last entry time) that
opens a panel for judges. Urdu / English toggle. Offline status shown as normal, not an error.

**Colours:** paper background, ink text, green for money in, brick red for money out, amber
for credit. One accent for the main button. WCAG AA contrast, 48 px+ touch targets.
**Type:** Noto Nastaliq Urdu for Urdu, one clean sans for numbers and English.

## 6. How it works (offline pipeline)
1. Hold button → microphone recording (16 kHz mono).
2. Release → audio goes to a Web Worker running the on-device speech model (chosen by the
   speech test now running). Model downloads once, then is cached for offline use.
3. Text → **rule-based parser** in TypeScript: Urdu and Roman Urdu number words
   ("dhai sau", "saarhe teen hazaar", "paintaalees sau"), action words (becha, khareeda,
   kharcha, kiraya, udhaar, wapas), units (kilo, meter, darjan), names. Unit-tested.
4. Confirm card → save to IndexedDB on the device. Totals computed from entries.
5. Service worker caches the app shell so it opens with no internet.
Profit: sale price minus the latest cost of the same item from "stock bought" entries;
if unknown, the day shows money in minus money out.

Entry shape: `{ id, type, item, qty, unit, unitPrice, total, party, heardText, createdAt }`.

## 7. Reliability
- If the model is still downloading or speech fails: "Type instead" and "Try a sample"
  always work. Samples are pre-recorded audio clips, labelled as demo.
- Parser unsure (no amount found): the confirm card asks for the missing field instead of
  guessing.
- No server, no keys, no personal data leaves the phone.

## 8. Out of scope (cut)
Accounts, cloud sync, VAT/tax, multiple shops, voice read-back if no
offline Urdu voice exists on the device, any online AI.

## 9. Build order (chunks; each: build, test, commit)
| # | Chunk | Target |
|---|---|---|
| 1 | Scaffold, tokens, Urdu font, `/app` shell, IndexedDB store | 01:50 |
| 2 | Parser + unit tests (needs no model) | 02:15 |
| 3 | Speech worker with the chosen model, hold-to-speak, confirm card | 02:50 |
| 4 | Today + Hisaab screens, samples, device meter, offline service worker | 03:30 |
| 5 | Showcase site `/` (GSAP/Lenis), using real measured numbers | 04:20 |
| 6 | QA, low-end checks, polish. **Freeze 04:45** | 04:45 |
| 7 | Video, README, ARCHITECTURE, Devpost, station card, submit | 05:30 |

Chunk 5 can run in a parallel session while chunks 3-4 are built, since it touches only `/`.

## 10. Decisions for Raja
1. Name: "Bolta Khata" or another.
2. With fully offline, Claude is not inside the product (the AI is the on-device speech
   model). Fine, or add one optional online feature later?
3. One named user for the pitch (e.g. a real crochet seller or shopkeeper you know).

## 10. Added 02:46 PKT (Raja)
POS command layer, built by Codex in `src/lib/pos`: change a price, add stock, ask for stock
or profit, with confirm/cancel by voice ("haan"/"nahi"). Optional spoken reply only when the
device has an offline Urdu voice. Ordinary entries still go through the confirm card.
