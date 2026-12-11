# Security audit: medium depth

Scope: `main` at b87c321. Manual review of each trust boundary (voice and typed input, parser and
POS, storage, service worker, speech worker, build output, dependencies, git history), plus
hostile-input timing tests. Severity scale: **High** (data loss or leak, or code runs in the
browser), **Medium** (wrong data saved, or a safety claim the app does not enforce), **Low**
(hardening, minor), **Info** (note for the write-up). No agents, no external scanners beyond `npm audit`.

## Checked and passed
- **Secrets:** no `.env*` tracked; key-pattern scan of the working tree and the full git history found nothing.
- **Dependencies:** `npm audit` (dev and prod) reports 0 vulnerabilities.
- **Injection:** no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `document.write`.
  Transcripts, names and notes render as React text.
- **Speech model:** loads from `/models/shruti-ur/` and `/models/ort/` (same origin). The Hugging Face
  base in `src/lib/speech/vendor/shruti.mjs` is used only when no local base is passed.
- **Outbound data:** only same-origin fetches (samples, model, app shell). Entries never leave the device.
- **Hostile input:** 40 KB of Urdu or 20,000 tokens parse in under 0.4 s; no catastrophic regex
  backtracking found. A 400-digit number is handled without error.
- **External link:** `Showcase.tsx` uses `target="_blank" rel="noopener"`.
- **Build output:** no source maps in `out/`.
- **Destructive action:** "Clear my data" asks for confirmation before `clearAll()`.
- **Service worker messages:** the only message it answers is the fixed string `bolta-khata-cache`
  and it returns status flags, no data.

## Findings

### 1. Medium: the 1 crore limit is enforced only on the typed form
- The limit `MAX_AMOUNT = 10_000_000` lives in `src/components/app/EntrySheet.tsx:51`, and the UI
  tells users "Up to 1 crore" (`src/content/strings.ts:106`).
- The voice confirm path saves without that check: `src/lib/pos/index.ts:169-170` calls `addEntry`
  and `setProductPrice` directly. `src/lib/store.ts` only checks for safe integers (lines 116, 184, 220).
- The Products sheet has the same gap: `src/components/app/ProductsView.tsx:80` passes `Number(price)`
  straight to `setProductPrice`.
- **Impact:** a mis-heard number such as 9,99,99,999 can be saved after a single "haan". The
  confirm card shows the figure, so the risk is a careless yes, not a silent save.
- **Fix:** put the 1 crore check in `store.ts` (`addEntry`, `setProductPrice`, `setProductCost`)
  so every path is covered, and make the voice confirm card refuse amounts above the limit with the
  existing `amountTooBig` message. Add a test.

### 2. Low: no input length limit on the typed box and voice text
- Typed and transcribed text has no length cap. 40 KB parses in about 0.4 s on this laptop. A
  phone with 4x CPU throttle will be slower. This only hurts the user's own device.
- **Fix:** cap the input at about 300 characters and show "Too long, say it shorter".

### 3. Low: no security headers
- No Content-Security-Policy, `X-Content-Type-Options` or `frame-ancestors` (clickjacking).
- **Fix:** add a `vercel.json` with `headers`: `default-src 'self'` plus `'wasm-unsafe-eval'` (needed by
  onnxruntime), `X-Content-Type-Options: nosniff`, `frame-ancestors 'none'`. Re-test the speech model after.

### 4. Low: the service worker caches every same-origin GET
- `public/sw.js` (fetch handler, around line 104) stores any same-origin GET response.
- **Impact:** small today, since the app has no per-user responses, but it is broader than needed.
- **Fix:** cache only `/_next/static/`, `/models/`, `/samples/` and the app shell.

### 5. Low: no recording length cap
- `src/lib/speech/recorder.ts` keeps every audio chunk in memory until the user stops. A forgotten
  hold of the mic button keeps growing memory.
- **Fix:** stop recording automatically after about 20 seconds and show the existing "try again" message.

### 6. Info: plain-text storage on the device
- Entries, products and credit are stored unencrypted in the browser's IndexedDB. Anyone with an
  unlocked phone can read them. That is normal for a shop ledger, and "Clear my data" is the mitigation.
- **Write-up:** say "stored on this device", never "encrypted" or "secure".

## Not checked
- Real-phone and other-browser behaviour; offline update path; a penetration test; fuzzing beyond the
  inputs above; review of the Shruti model weights beyond its source.

## Summary
No high-severity issues. One Medium (the amount limit is not enforced on the voice and Products
paths), four Low, one Info. The Medium is the one to fix before the demo.

---

## Follow-up: Codex merge reviewed, fixes applied (Dec 12, 04:50 PKT)

**Method and depth, stated plainly.** This is a manual review that follows the guidance and severity scale of the
Cloudflare `security-audit` skill. It was run at medium depth by one reviewer, with no sub-agents and without the skill's
full multi-agent workflow. It is not a penetration test. Findings use the IDs SA-01 to SA-06 from the report above.

**Codex's merged changes (`core`, 3 commits) were read for:** input limits, rendering of untrusted text, storage and
cross-tab sync, new network or code-execution paths.
- No new `innerHTML`, `eval`, `new Function`, or network calls. Cross-tab sync uses `BroadcastChannel` with the fixed
  string `"changed"` only; no data travels on it.
- New numeric inputs (markup %, cost, restock) are range-checked in `store.ts` (`MAX_AMOUNT`, markup 0 to 10,000).
- `parser/safety.ts` only reads text with regexes over a bounded word list.

| ID | Finding | Status |
|---|---|---|
| SA-01 | 1 crore cap only on the typed form | **Fixed by Codex** (`validateEntry`, `saveProduct`, `setProductPrice` in `store.ts`; voice path in `pos/index.ts`). Test added in `tests/security-limits.test.ts`. |
| SA-02 | No input length cap | **Fixed here**: `MAX_TEXT_LENGTH = 300` in `parser/safety.ts`, enforced in `pos/index.ts` before parsing, plus `maxLength` on the typed box. Tested. |
| SA-03 | No security headers | **Fixed here**: `vercel.json` (CSP, `nosniff`, no-referrer, frame-ancestors none, microphone allowed for self only). Checked on a local copy of the built app served with these headers: app opens, a sample runs, the speech engine's WebAssembly compiles, zero CSP violations. Not checked on the live Vercel host or with real mic input. |
| SA-04 | Service worker cached every GET | **Fixed by Codex**: only `/_next/static/`, `/models/`, `/samples/` and the app shell are cached (`public/sw.js`). |
| SA-05 | No recording length cap | **Fixed here**: audio past 30 s is dropped in `speech/recorder.ts`. Codex also made mic failures visible errors. Not tested with a real microphone. |
| SA-06 | Data is plain text on the device | **Accepted**, wording rule kept: say "stored on this device", never "encrypted". |

**CSP trade-off:** `script-src` keeps `'unsafe-inline'` because the static Next.js export inlines its start-up scripts.
Removing it would need per-build hashes. This weakens the CSP against injected script, but the app has no HTML sinks and
renders all text as text.

**Still not checked:** real phones and other browsers, the offline update path, fuzzing, the model weights, the live deployment.
