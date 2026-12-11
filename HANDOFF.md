# HANDOFF

Short status for whoever picks this up next. Rules: `AGENTS.md`. Product: `docs/SPEC.md`.

_Last updated: 12 Dec 2026, ~01:40 PKT_

## Done
- Idea chosen: **Bolta Khata**, a fully offline voice ledger (spec in `docs/SPEC.md`).
- Next.js 16 static-export scaffold, design token placeholders, Urdu font, RTL shell.
- Contracts: `src/lib/types.ts` and working stubs for parser, store, ledger, speech, device
  meter, samples, offline. UI can be built against them today.
- Two-agent setup: Claude on `main` (UI), Codex on `core` (everything in `src/lib`).
  Brief: `docs/CODEX.md`.

## In progress
- Claude: design system and `/app` Today screen on the stubs.
- Codex: C1 parser + tests.
- Speech model test (`docs/spike-offline-speech.md`): provisional pick Shruti Urdu; report
  being finished.

## Next (sync points, PKT)
- 02:30 merge `core`: real parser. 03:10: storage + speech. 03:45: offline. Freeze 04:45.

## Open decisions (Raja)
- Name "Bolta Khata" (repo rename later). One real shopkeeper for the pitch.
