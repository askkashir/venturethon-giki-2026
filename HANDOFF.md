# HANDOFF

## Current — Codex UI takeover, 12 December

Raja explicitly authorized Codex to take over the remaining UI while Claude was near its usage limit,
superseding the earlier file ownership restriction for this work. Core commits 5a4b34f and 04d4f44 are included.

Implemented: default markup setting and explicit selling-price suggestion; live sale cost/profit/loss and
both percentages; below-cost warning with save allowed; decimal costs; atomic product edit plus weighted
priced restock; open product forms follow live updates without overwriting dirty inputs; stale async reads
are discarded. Product add refuses duplicate names; repeated sale submits are guarded.

Browser verified at 360×640: cost400 +20% →480; sale500 →profit100 /25% on cost /20% margin;
sale350 →loss50 and saved; 8 remaining at400 +8 delivered at200 →16 at300; concurrent tab changes
preserve dirty price and refresh untouched stock; decimal cost300.5; saved sale retains original400 cost;
Urdu expense/credit questions; RTL; offline reload and pricing-setting persistence. No page errors.

Tests/build and final push details are recorded in docs/CORE-NOTES.md. Physical phone and real Urdu
speaker/noise tests remain unverified. No new public deployment has been performed by Codex.

The older sections below are historical and no longer describe the current implementation status.

Short status for whoever picks this up next. Rules: `AGENTS.md`. Product: `docs/SPEC.md`.

_Last updated: 12 Dec 2026, 03:50 PKT (Codex hit its usage limit; Claude owns everything until it resumes)_

## Done (all on `main`, tests 163 pass, production build passes)
- Parser, store, ledger, real Urdu speech model, offline service worker, device meter (Codex, merged).
- App `/app`: Today, Entries, Report, type-instead, samples, demo week, clear data, ur/en + RTL.
- Offline shop commands (price, stock, "how much stock", profit) via `createPosSession()`:
  reply card with Yes/Cancel; a sale above stock shows "Insufficient stock" on the confirm card.
- POS layer (03:50): product names are always stored in English (sound matching maps "بلیک کارپٹ",
  "kala carpet" to "black carpet"; unknown Urdu names are refused, no duplicates); "5 red mat 600" =
  5 × 600 when 600 is the product price, else 600 is the total; products carry a cost price so profit
  is known; the Products tab adds and edits products (price, cost, stock, restock).
- Voice phrase coverage (04:00) is locked by `tests/voice-phrases.test.ts` (Urdu script and Roman): sale, purchase,
  price, stock set, restock ("aur aa gaye"), stock/price/sales/profit/expense/credit questions, expenses, credit.
  Fixed: Roman "red mat" was read as the negation "mat" and refused; "اور آ گئے" saved a sale; ranking questions
  ("what sold most") saved a junk sale, they are now refused and the Report page shows best sellers.
- The small offline LLM test scored 0/10 (see `docs/POS-PLAN.md`): it is NOT in the app. The "agent" is the
  rule-based command layer. Do not claim an LLM anywhere.
- Amounts above 1 crore are refused on the confirm card.

## Outstanding
- Not tested by hand: live mic with product names; fresh-profile auto-seed; Urdu UI of the Products sheet;
  `npm run build` since the POS commits. P5 daily report not built.
- C5 speech accuracy (was Codex's): fast reading gave a blank amount; test with real mic.
- Live mic and spoken "haan/nahi" not tested by hand. Optional read-aloud only works if the
  device has an Urdu voice.
- Production-build offline test by Claude not done (Codex verified earlier).
- Showcase `/` paused (ask Raja). Doc placeholders, SUBMISSION text, video.
- Deploy only at the very end with Raja's yes.

## For Codex when it resumes
`git merge origin/main` into `core`, read `docs/CODEX-PROMPT-2.md` part C5 (speech accuracy),
touch only `src/lib/**` (not `types.ts`), `public/sw.js`, `tests/**`, `docs/CORE-NOTES.md`.
