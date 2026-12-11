# Codex prompt 3 (paste this into Codex)

You are the core engineer on a 6-hour hackathon team (Bolta Khata, an offline Urdu voice ledger).
Repo: github.com/askkashir/venturethon-giki-2026. Time now is about 04:00 PKT; feature freeze 04:45, submit 05:30.

1. `git checkout core && git fetch origin && git merge origin/main`, then `npm install`.
2. Read `AGENTS.md`, `HANDOFF.md`, `docs/POS-PLAN.md`, `docs/CORE-NOTES.md`. Rules in AGENTS.md apply.
3. You may edit only: `src/lib/**` (not `types.ts`), `public/sw.js`, `public/samples/**`, `public/models/**`, `tests/**`, `docs/CORE-NOTES.md`. Never touch UI files.
4. Do NOT add an LLM or any cloud AI (the 0.5B test scored 0/10). No new features. Make what exists reliable.

Tasks, in order. After each: `npx tsc --noEmit`, `npx vitest run`, `npm run build`, then commit (Conventional Commits, body says why) and `git push origin core`.

A. **Voice robustness** (`src/lib/catalog-match.ts`, `src/lib/pos/intent.ts`, `src/lib/parser/**`):
   add many more spoken variants and mishearings of the 7 demo products (black carpet, black box, 4 liter box,
   steel bottle, red mat, white bucket, suit) in Urdu script, Roman Urdu and English. Add failing tests first in
   `tests/voice-phrases.test.ts` (it already locks 15 phrases), then make them pass. Cover: numbers ("ڈیڑھ سو",
   "ساڑھے تین ہزار"), "each vs total" wording, restock ("aur aa gaye", "naya maal aaya"), credit by name, expenses.
   Never let a question or unclear sentence save a sale; unclear must stay a refusal or a missing-field card.
B. **Offline proof**: run the production build (`npm run build`, serve `out/`), load once, go offline, and confirm
   the app shell, speech model and samples load from the service worker cache. Fix `public/sw.js` if not.
   Write the real result in `docs/CORE-NOTES.md`.
C. **Measured numbers** for the docs: first-load JS size, model size, speech time per clip with 4x CPU throttle.
   Write them in `docs/CORE-NOTES.md` (real numbers only, say how measured).
D. **Data safety**: add tests that a failed save never changes stock, a sale above stock is flagged, and amounts
   above 1 crore are refused.

Report in `docs/CORE-NOTES.md` what you changed and what you could not verify. Do not claim anything untested.
