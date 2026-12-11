# HANDOFF

Short status for whoever picks this up next. Rules: `AGENTS.md`. Product: `docs/SPEC.md`.

_Last updated: 12 Dec 2026, 02:55 PKT (Codex hit its usage limit; Claude owns everything until it resumes)_

## Done (all on `main`, tests 123 pass, production build passes)
- Parser, store, ledger, real Urdu speech model, offline service worker, device meter (Codex, merged).
- App `/app`: Today, Entries, Report, type-instead, samples, demo week, clear data, ur/en + RTL.
- Offline shop commands (price, stock, "how much stock", profit) via `createPosSession()`:
  reply card with Yes/Cancel; a sale above stock shows "Insufficient stock" on the confirm card.
- Amounts above 1 crore are refused on the confirm card.

## Outstanding
- C5 speech accuracy (was Codex's): fast reading gave a blank amount; test with real mic.
- Live mic and spoken "haan/nahi" not tested by hand. Optional read-aloud only works if the
  device has an Urdu voice.
- Production-build offline test by Claude not done (Codex verified earlier).
- Showcase `/` paused (ask Raja). Doc placeholders, SUBMISSION text, video.
- Deploy only at the very end with Raja's yes.

## For Codex when it resumes
`git merge origin/main` into `core`, read `docs/CODEX-PROMPT-2.md` part C5 (speech accuracy),
touch only `src/lib/**` (not `types.ts`), `public/sw.js`, `tests/**`, `docs/CORE-NOTES.md`.
