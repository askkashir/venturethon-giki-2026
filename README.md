# Bolta Khata — speak, and the ledger writes itself

Built at Venturethon (GIKI), theme "AI for the Next Billion", 12 Dec 2026.

A web app for small shopkeepers and home sellers in Pakistan who keep no written records.
Hold a button, say in Urdu what you sold, bought, spent or gave on credit
("teen suit beche, paintaalees sau ke"), check the card, and it is saved. A simple report shows
money in, money out, what is left, profit and who owes you.

**Status: being built during the event.** This README describes the target; anything not
built yet is marked in [HANDOFF.md](HANDOFF.md).

## How it works
- Speech is turned into text **on the device** by a small Urdu speech model running in the
  browser (Web Worker + ONNX). No internet, no account, no cost per use.
- A rule-based parser reads Urdu script and Roman Urdu: numbers ("paintaalees sau" = 4,500),
  actions (becha, khareeda, kiraya, udhaar), items, units and names.
- Entries stay on the phone (IndexedDB). Nothing is sent to a server.
- Two pages: `/` is the presentation page (showcase, animated), `/app` is the real app
  (light, no animation libraries).

## Run it
Requires Node 20+ and npm.

```bash
npm install
npm run dev        # http://localhost:3000 (showcase) and http://localhost:3000/app (app)
npm test           # unit tests (parser, ledger, store)
npm run build      # static export into out/
```

## Project map
| Path | What |
|---|---|
| `src/app/` | Pages: `/` showcase, `/app` the app |
| `src/components/` | UI components |
| `src/content/strings.ts` | Every UI string in Urdu and English |
| `src/lib/types.ts` | Shared data types (the contract between UI and core) |
| `src/lib/parser/` | Urdu / Roman Urdu sentence to ledger entry |
| `src/lib/store.ts`, `ledger.ts` | On-device storage and money maths |
| `src/lib/speech/` | Microphone and on-device speech model |
| `public/sw.js` | Offline service worker |
| `docs/` | Spec, speech model test, test sentences, submission drafts |

## Docs
- [docs/SPEC.md](docs/SPEC.md) — what we are building and why
- [AGENTS.md](AGENTS.md) — rules for the coding agents (two agents build in parallel)
- [docs/CODEX.md](docs/CODEX.md) — brief for the core engineer
- [HANDOFF.md](HANDOFF.md) — current status
