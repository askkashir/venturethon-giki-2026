# Core notes

## Round 3 — current integration contract (12 December)

Raja requested live product updates, weighted cost, default profit percentage, below-cost warnings, and expense/credit robustness. These additions supersede the earlier pause. The existing Shruti Urdu model and decoder stay unchanged; no LLM or cloud service is added.

### Requests to Claude — UI work you can start now

- Merge `origin/core` after the Round 3 push. Core files remain Codex-owned; screens/hooks/settings remain Claude-owned.
- Add default profit percentage to the product/admin panel using `getDefaultMarkupPercent()` and `setDefaultMarkupPercent(percent)` from `store`. It starts at zero until the shopkeeper chooses it. Use `priceFromMarkup(cost, percent)` from `costing` as an explicit suggested selling price, without overwriting an existing selling price silently. Cost 400 with 20% markup suggests 480.
- Use `saleMargin(product.cost, qty, actualTotal)` from `costing` in EntrySheet and update it whenever the user edits quantity or total. Show `profit`, `markupPercent` (profit / cost), and `marginPercent` (profit / sales). Cost 400 sold at 500 means profit 100, 25% on cost, 20% of sales. When `belowCost` is true show a visible warning and the loss; still allow the sale. Unknown cost stays unknown. The POS reply also includes this explanation, but current page.tsx discards the message when opening EntrySheet, so the sheet needs its own display.
- For a stock delivery with a new purchase price use `restockProduct(item, qty, unitCost)` instead of `setProductCost` followed by `adjustStock`. It atomically weights remaining stock and new cost (10 at 100 plus 10 at 200 becomes 20 at 150). It does not create a payment entry; use `addEntry` with type purchase if the delivery/payment should appear in the ledger. `setProductCost` remains an explicit manual correction of the whole current cost.
- Live-view inspection: `useProducts` already subscribes and page summary/report depend on products. ProductSheet retains the selected Product and initializes fields once, so a sheet opened before another change can retain stale values. Keep dirty edits safe but synchronize untouched fields with the current product. Add a request generation guard in useProducts/useEntries if needed so an earlier read cannot replace a newer result. Browser results will be appended below after testing.
- Real sales now save an additive internal `costBasis` snapshot, so future restocks/cost edits do not rewrite realized profit. Shared `types.ts` remains unchanged; legacy entries retain the prior historical fallback. Avoid reconstructing entries with a fixed field whitelist when exporting/importing if snapshots must survive.
- Show core save errors and retain the draft. Store now rejects amounts above 1 crore atomically, including voice confirmation. A sale above known stock is flagged before voice confirmation. A below-cost sale is allowed.

### Verification

Round 3 core: TypeScript check, all 234 tests, and the production static build passed. Phrase coverage now includes 63 session cases for product variants, Urdu numbers/fractions, restocks, each versus total, expenses, credit and safe refusals. Regression tests first reproduced the total-multiplication and unsafe-confirmation failures. Four recorder tests cover preserving the final chunk and refusing truncated/interrupted capture. No model/decoder/filter change or dependency addition was made.

Data tests cover weighted acquisition cost, original sale-cost snapshots, below-cost sales, purchase correction/undo, sample isolation, failed IndexedDB write rollback (ledger, stock, cost, notifications), stock limits and the 1-crore ceiling. Existing store subscription tests observe committed stock/cost changes without a refresh. Browser/offline measurements will be appended after testing. Do not interpret these tests as completed UI work or measured physical speech accuracy.

## Approved contract

- Raja approved `AddEntryOptions.createdAt` at 02:05 PKT for the UI's sample week. The supplied `main` snapshot includes the shared type. Keep a past timestamp, clamp a future timestamp to now, and default to now when omitted.

## C1 and C2 handoff

- C1 covers all ten fixture sentences in Urdu script, Roman Urdu, and digit forms. A missing transaction type or total is returned for the confirmation card.
- C2 opens an empty IndexedDB ledger. The sample-week dates follow the approved contract, with a test for past, future, and omitted timestamps.
- Day and week profit include sales with a known earlier purchase cost. Unknown profit stays null when no sale in the period has a known cost.

## C3 speech handoff

- The first mic press starts Shruti Urdu in a dedicated worker. ONNX model and WASM requests stay on the app origin. The worker uses one thread on the static deployment and up to four on a cross-origin-isolated host.
- Uses bundled `onnxruntime-web` from the existing lockfile and the Apache-2.0 `shruti-onnx` 0.2.0 browser code in `src/lib/speech/vendor`. The local copy uses browser fetch and keeps words as words. No package manifest change is needed.
- The model recognized all three synthetic demo recordings in the production worker. Chrome Playwright verified the offline recorder flow with synthetic microphone input.

## Requests to Claude for voice

- In `useSpeak`, releasing while the first permission prompt is open can be ignored because the phase is still preparing. After `startRecording()` resolves, check `holding.current` before switching to listening and immediately stop any abandoned capture.

## C4 offline and demo handoff

- Production registers the service worker on app startup. It caches the app shell, fonts, audio worklet and three demo WAVs. The first mic press downloads and initializes voice. Wait until voice is ready before going offline. The app shell and offline voice have separate readiness indicators.
- Chrome Playwright verified offline reload, cached model initialization, a 4,500-rupee sample sale, and that the saved sale persisted after another offline reload.
- After an offline reload, the simulated microphone captured a slower synthetic reading of fixture 01. Playwright asserted Sale, 3 suits, 4,500 rupees and an enabled Save button. Shruti spelled the number `پینٹالیس`, which the parser handles. A faster synthetic reading produced `سکے`; the parser left the amount blank in that run. A retest after merging upstream `main` passed the offline sample and persistence checks. The simulated mic emitted `تین سو بے جے پینتالیس سو کے`, so the confirmation card requested the transaction type. Use the sample flow for a repeatable demo. A live speaker and a physical phone remain unverified.
- The demo WAVs are synthetic, generated by macOS's Lekha voice from phonetic Devanagari spellings, then converted to 16 kHz mono PCM. Expected transcripts are the text actually returned by Shruti.

## Local measurements

12 December 2026, Apple-silicon Mac, Chrome headless with the production static export on localhost. Fresh browser context per run, no cross-origin isolation, one inference thread. Worker load is from creation to the ready message. Per-clip timing includes inference and worker messaging. MB uses 1,000,000 bytes.

- Model binaries and metadata total 32,289,205 bytes (32.29 MB).
- WASM binary and its loader total 14,873,590 bytes (14.87 MB).
- The two sets total 47,162,795 bytes (47.16 MB).

| Measured | Normal | Chrome DevTools 6× page CPU setting |
| --- | ---: | ---: |
| Worker load | 5,548 ms | 6,031 ms |
| 01 — suit sale | 279 ms | 311 ms |
| 04 — shop rent | 212 ms | 235 ms |
| 08 — electricity bill | 206 ms | 222 ms |
| Page JS heap after clip 08 | 8.31 MB | 8.25 MB |

The Chrome DevTools setting was applied to the page and the table reports observed wall time. Chrome refused to apply that setting directly to the worker target, so the table gives no verified worker slowdown. A separate DevTools read immediately after worker load reported 2.92 MB of worker JS heap and 47.41 MB of backing storage. These heap readings do not measure total renderer use or budget-phone support.

## GitHub integration

GitHub authentication was restored after the 02:30 PKT sync attempt. The verified C1–C4 changes were applied in order on top of the upstream `core` branch after fast-forwarding it to `main` at `9ebefea`. Use `origin/core` for integration with the UI.

## Voice POS integration for Claude

The existing speech model produces text. The POS layer runs entirely in the browser and gives that text a typed intent. The command session drafts every write and commits it only after a separate yes. The existing ledger editor can still save corrected entries directly.

Use one `createPosSession()` per AppScreen instance from `@/lib/pos`. Pass the mic transcript or typed command to `await session.handle(text, "voice" | "typed" | "sample")`. Use `reply.message[lang]` for visible text on every reply. Render it as text.

| Reply kind | UI action |
| --- | --- |
| `entry` | Use `reply.entry` as the existing confirmation sheet's parse result and preserve `reply.source`. Keep the voice draft alive only if the UI still offers voice confirmation of the unchanged original. When editing, saving with the existing button, or dismissing, call `session.reset()` to discard the voice draft. |
| `confirmation` | Display the proposed catalog change. Confirm and Cancel buttons can call `handle("haan")` and `handle("nahi")`. Accept the same replies through the mic. |
| `clarification` | Show the question and leave the microphone and typed command available. A new complete command replaces the draft. |
| `answer` | Display the result for a read-only query like `suit ka stock kitna hai`. |
| `saved` | Display the result when `haan` commits a pending command. |
| `error` | Display the store error if an attempted sale exceeds recorded stock. Keep the draft available for retry or cancel. |

Call `stopPosSpeech()` before recording. Use `speakPosResponse(reply.message.ur, "ur")` from `@/lib/pos/voice-output` to read a response aloud where the browser has a matching local voice. Put a Replay button on the card if speech playback needs a tap. Catch store errors when using the existing entry editor and surface the message without losing the draft. In particular, known stock cannot go below zero. For the Today and Report profit calculations, pass the full ledger into `summarizeDay` and `weekReport` so earlier purchases remain available as cost history.

One walkthrough using typed commands or mic transcripts:

1. `suit ki qeemat pandrah sau kar do` → `haan`.
2. `das suit aur aaye` → `haan`.
3. `teen suit beche` → `haan`. The confirmation shows three suits and Rs 4,500 using the catalog price.
4. `suit ka stock kitna hai` → 7. `aaj kitna munafa hua` reports missing purchase costs unless a priced purchase was recorded.

The POS answers cover specified commands for sales, purchases, expenses, credit, selling prices, stock, money in/out, gross profit and distinct recorded customer names. Existing data migrates in place. Demo entries never affect real stock or POS reports. Use one consistent stock unit per product. Gross profit uses historical purchase costs. Returns, discounts and richer customer analytics are outside this increment. Live shop audio and the combined Claude UI still need a browser or phone walkthrough.

## Handoff to Claude — Codex usage limit nearly reached

Raja reports Codex is very near its usage limit and requests a graceful stop. Claude should take over the remaining heavy implementation, integration and QA. When Raja says Codex's limit has reset, Codex should fetch the latest branches, read this handoff and Claude's subsequent notes, and resume from Claude's latest state.

### Verified state

- The working POS implementation is pushed to origin/core at 3c5aaef.
- All 123 tests passed and the production static build passed.
- The command parser, session confirmation flow, IndexedDB catalog, atomic stock and ledger updates, read-only reports and optional local Urdu playback are implemented.
- Existing shared types and original module signatures are preserved.
- The UI integration contract and walkthrough are in the preceding section.

### Claude's next work

1. Merge origin/core into main. Latest main observed here was b9a8a73.
2. Wire microphone transcripts and typed commands to one persistent createPosSession instance. Render each reply kind, preserve the existing editable entry card, reset stale drafts and support yes/no confirmation.
3. Surface store errors without losing the user's draft. Use full ledger history for profit calculations.
4. Verify the whole flow in the actual UI and offline. Set a price, add stock, sell using that price, confirm, query stock, and query profit with and without known purchase costs. Verify cancel and duplicate-confirm behavior.
5. Complete speech accuracy testing. The requested ten sentences at three synthetic speeds remains unfinished. Earlier live microphone simulations produced variable recognition. Do not quote an accuracy count for an unrun matrix.
6. Keep visible replies available when there is no installed local Urdu voice. Optional playback requires a local Urdu voice. Use consistent inventory units per product.
7. Update the submission and showcase claims to match measured behavior. Physical phone and live shop audio testing remain pending.

### Resume information

The authenticated checkout used by Codex is /Users/hashir/Downloads/Hackathon/venturethon-giki-2026-upstream on core. The original ZIP-based checkout is separate. No new dependencies were added for the POS increment. Temporary browser scripts are under /tmp/venturethon-browser, and synthetic clips are under /tmp/venturethon-clips. These temporary artifacts are outside Git.

Before handing work back after the limit reset, record current commits, remaining failures, measurement results and the next concrete task in this document or a handoff document. Raja will tell Codex when to resume.

## Speech accuracy (Claude, 03:00 PKT)
Codex ran out of usage before C5. Done: the observed mishearing "تین سو بے جے …" (suit becha) is now repaired in `parseUtterance` (`HEARD_REPAIRS`) and tested; a lone fragment like `سکے` still returns `missing`. NOT done: the 10 sentences x 3 speeds matrix. No accuracy count exists, so none may be quoted in the README or Devpost.

## 03:40 — cost price (Claude, Codex was out of limit)
- `Product.cost?: number | null` and `setProductCost(item, cost)` added in `store.ts`.
- `ledger.ts`: `summarizeDay`, `weekReport`, `summarizePeriod` take an optional last argument `costs` (`costMap(products)`). A purchase on record still wins; the product cost is the fallback, so profit is not "unknown" for products with a cost.
- Product names in voice commands are now mapped to the English catalog product (`src/lib/pos/index.ts` `resolveProducts`).
