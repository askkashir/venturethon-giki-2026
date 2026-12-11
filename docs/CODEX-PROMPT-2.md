# Codex prompt, round 2 (paste as is)

Raja approved the POS command layer. Build it, and fix speech accuracy too. Claude will wire the UI on `main` in parallel, so push the contract first.

Status: C1 to C4 are merged into `main`. All 60 tests pass and the build passes. In the app, the sample, typed Roman Urdu, saving, totals, the report, the demo week, the Urdu screen and offline reload all work. Do not break any of that.

Run `git fetch && git checkout core && git merge origin/main` first. Same file ownership and rules as before (`AGENTS.md`, `docs/CODEX.md`). Push to `core` after each step, with `npm test` and `npm run build` passing.

## P0: push the POS contract within 15 minutes (Claude is blocked on it)
- Push `src/lib/pos/index.ts` with the final exported types and the `createPosSession()` signature. Push `src/lib/pos/voice-output.ts` with `speakPosResponse(text, lang)` and `stopPosSpeech()`. Working stubs are fine.
- The reply must be a union on `kind`: `entry`, `confirmation`, `clarification`, `answer`, `saved` and `error`.
  - An `entry` reply carries `reply.entry: ParseResult` (the existing type from `types.ts`, so the confirm card can show missing fields) and `reply.source`.
  - Every other kind carries `reply.message: { ur: string; en: string }`.
- Put the contract and one example of each reply kind in `docs/CORE-NOTES.md`.

## P1: POS layer (target 03:40)
- `session.handle(text, source)` must accept the transcript or typed text.
- Ordinary sales, purchases, expenses and credit must still come back as `kind: "entry"`, through the existing `parseUtterance`. The current flow must keep working unchanged.
- Changing a price, adding stock, a stock question and a profit question work offline from IndexedDB. Store stock and prices in new stores. Do not change the shape of the existing `entries` store.
- When the parser is unsure, return `clarification`, never a wrong number.
- `speakPosResponse` uses the browser's `speechSynthesis` only when an Urdu voice exists. Otherwise it does nothing and returns false. No network.
- Write tests for each command and for the confirm (`haan`) and cancel (`nahi`) path.

## C5: speech accuracy (target 04:30, after P1)
1. Run each of the 10 sentences in `docs/test-sentences.md` through Shruti at 3 speeds or voices (synthetic is fine). Include the `سکے` and `تین سو بے جے` cases you already saw.
2. Add those spellings to the lexicon and number words. Add each as a test. A missing field must still come back as `missing`.
3. Put a table in `docs/CORE-NOTES.md` with a final count, for example "26 of 30".

## Hard stop
Feature freeze is 04:45 PKT. If P1 is not working by 04:15, push only the parts that pass their tests and say what is unfinished. Push nothing that breaks the existing ledger flow.

Report at the end:
- What passed and what failed.
- Any number the README or Devpost should quote: accuracy count, memory, first voice-load time.

Never touch UI files.
