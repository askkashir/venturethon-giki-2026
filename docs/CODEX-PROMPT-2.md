# Codex prompt, round 2 (paste as is)

Good work: C1 to C4 are merged into `main` at `e2a4dc0`. All 60 tests pass, the build passes, and in the app the sample, a typed Roman Urdu credit, saving, totals, the report and reload all work.

Run `git fetch && git checkout core && git merge origin/main` first. Same file ownership and rules as before (`AGENTS.md`, `docs/CODEX.md`). Feature freeze is 04:45 PKT. Push to `core` after each chunk, with `npm test` and `npm run build` passing.

## C5: make speech-to-entry survive real speakers (most important)
Your notes say a faster reading produced `سکے` and the amount was left blank. Judges will speak fast, with accents.
1. Run each of the 10 sentences in `docs/test-sentences.md` through Shruti at 3 or more speeds, voices or pitches (synthetic is fine). Write down every way Shruti spells the numbers, actions and items.
2. Add those spellings to the lexicon and number words, so the amount and the action are found. Add each spelling as a test.
3. Do not guess when unsure: a missing field must still come back as `missing`.
4. Put a table in `docs/CORE-NOTES.md`: sentence, speed, Shruti text, parsed result, right or wrong. Give the final count, for example "26 of 30".

## C6: first-time voice load and memory
1. Run the production build (`npx serve out`) in Chrome at 6x CPU slowdown on Slow 4G. Measure how long the first press of "Hold and speak" takes until voice is ready, with the 47 MB download.
2. If `loadModel(onProgress)` does not report progress during the download, make it report it (0 to 1), so the UI can show a progress bar.
3. Measure the tab's total memory after one transcription (Chrome Task Manager or `performance.measureUserAgentSpecificMemory`). Write it down honestly.

## C7: only if C5 and C6 are done
- Sales of several items in one sentence: if the parser cannot handle them, return a clear `missing` rather than a wrong total. Add tests.

Report at the end: what passed, what failed, and any number the README or Devpost should quote (download size, first-load time, accuracy count, memory). Never touch UI files.
