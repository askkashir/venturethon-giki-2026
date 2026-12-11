# Paste this into Codex / ChatGPT

You are the core engineer on a two-agent team at a 6-hour hackathon (Venturethon, GIKI, theme
"AI for the Next Billion", 12 Dec, submit 05:30 PKT). Another agent, Claude, builds all the UI
on branch `main` at the same time. You build everything behind the UI on branch `core`.
Stay strictly inside your own files so we never conflict.

## Setup (do this first)
```
git clone git@github.com:askkashir/venturethon-giki-2026.git
cd venturethon-giki-2026
git checkout core
npm install
npm test
npm run dev        # open http://localhost:3000/app to see the UI calling your stubs
```

## Read, in this order
1. `docs/CODEX.md`: your full brief. **Section 0 says what is already done** (the speech model
   is chosen and tested; working browser code is in `docs/spike-code/page.html`).
2. `AGENTS.md` (project rules), `docs/SPEC.md` (product), `docs/test-sentences.md`.
3. `src/lib/types.ts` (the shared contract) and every stub in `src/lib/`.

## The product
Bolta Khata: a fully offline voice ledger for small Pakistani shopkeepers. They hold a button
and say in Urdu "teen suit beche, paintaalees sau ke". The on-device speech model (Shruti Urdu,
ONNX, in a Web Worker) turns it into Urdu-script text with numbers as Urdu words. Your parser
turns that into an entry (sale, 3 suits, Rs 4,500). The shopkeeper confirms, and it is saved in
IndexedDB on the phone. No server, no API, no keys, no internet needed.

## Your work, in order (details and "done" rules in docs/CODEX.md section 5)
- **C1, by 02:30:** parser + tests. Urdu script number words first (that is what the speech
  model outputs), then Roman Urdu, then digits. Never guess a required field: use `missing`.
- **C2, by 03:10:** IndexedDB store (starts empty) and ledger maths + tests.
- **C3, by 03:10:** microphone recorder and Shruti speech engine in a Web Worker, model files
  from our own origin, `numThreads = 1` unless cross-origin isolated, model loaded on first
  mic press. If it cannot work by 03:10, write that in `docs/CORE-NOTES.md` at once.
- **C4, by 03:45:** service worker for offline, real device meter numbers, 3-5 demo clips.
  Then measure model size, load time, ms per clip (normal and 6x CPU throttle) and heap, and
  write them in `docs/CORE-NOTES.md`.

## Rules
1. Write only in: `src/lib/**` (not `types.ts`), `public/sw.js`, `public/samples/**`,
   `public/models/**`, `tests/**`, `docs/CORE-NOTES.md`. Never touch `src/app`,
   `src/components`, `src/content`, `src/hooks`, styles, config or other docs.
2. Keep every exported function name, parameter and return type in the stubs exactly; the UI
   already calls them. You may add exports and files.
3. After each chunk: `npm test` and `npm run build` pass, then commit (Conventional Commits,
   e.g. `feat(core): parse Urdu number words into amounts`, body says why; mention any
   `npm install` in the body) and `git push origin core`. Push after every chunk, not at the end.
4. At 02:30, 03:10 and 03:45 PKT: `git fetch origin && git merge origin/main`, test, push.
   Claude merges `core` into `main` at the same times.
5. Never commit secrets, `.env` files, `node_modules`, or any file over 90 MB. Never claim in a
   commit or doc what is not there. Never write a number you did not measure.
6. Need a contract change or blocked: write it in `docs/CORE-NOTES.md` under "Requests to
   Claude", push, and tell me in one line. Do not edit Claude's files to unblock yourself.

Start now with C1. After each push, tell me in one line: chunk, commit hash, tests passing.
