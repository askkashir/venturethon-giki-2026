# Codex prompt, round 2 (paste as is)

Thanks for the POS idea, but please stop the POS command layer. Do not push it to `core`. The reasons:
- Stock counts are cut in `docs/SPEC.md` section 8.
- It changes the UI contract two hours before the 04:45 feature freeze.
- The core loop works now, and the biggest demo risk is fast speech leaving the amount blank.

Keep the POS work on a local branch if you want it for later.

Status: C1 to C4 are merged into `main` (`d7bd8e3`). All 60 tests pass and the build passes. In the app, the sample, typed Roman Urdu, saving, totals, the report, the demo week, the Urdu screen and offline reload all work.

Run `git fetch && git checkout core && git merge origin/main` first. Same file ownership and rules as before (`AGENTS.md`, `docs/CODEX.md`). Do not change the exports in `src/lib/types.ts`, the parser, the store, the ledger or the speech engine. Push to `core` after each chunk, with `npm test` and `npm run build` passing.

## C5: make speech-to-entry survive real speakers (most important)
1. Run each of the 10 sentences in `docs/test-sentences.md` through Shruti at 3 or more speeds, voices or pitches (synthetic is fine). Write down every way Shruti spells the numbers, actions and items. Include the `سکے` and `تین سو بے جے` cases you already saw.
2. Add those spellings to the lexicon and number words, so the amount and the action are found. Add each spelling as a test.
3. Do not guess when unsure: a missing field must still come back as `missing`.
4. Put a table in `docs/CORE-NOTES.md`: sentence, speed, Shruti text, parsed result, right or wrong. Give the final count, for example "26 of 30".

## C6: first-time voice load
1. Run the production build (`npx serve out`) in Chrome at 6x CPU slowdown on Slow 4G. Measure how long the first press of "Hold and speak" takes until the voice is ready.
2. Measure the tab's total memory after one transcription. Write it down honestly.
3. Do not change `loadModel`'s signature. If adding download progress looks worthwhile, write the proposal in `CORE-NOTES.md` and I'll decide.

## C7: only if C5 and C6 are done
- Sales of several items in one sentence: if the parser cannot handle them, return `missing` rather than a wrong total. Add tests.

Report at the end:
- What passed and what failed.
- Any number the README or Devpost should quote: download time, accuracy count, memory.

Never touch UI files.
