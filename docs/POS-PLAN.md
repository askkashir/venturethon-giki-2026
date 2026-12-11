# POS plan — make Bolta Khata a real shop counter (12 Dec, 03:30 PKT)

Plan only. Nothing here is built yet. Time left to feature freeze (04:45): about 75 minutes.
Codex is offline, so Claude builds core and UI.

## What works today (tested by a probe on the real parser)
- Sale: "پانچ ریڈ میٹ بیچے آٹھ سو" → sale, red mat, qty 5, Rs 800, stock goes down.
- Purchase: "دس بلیک باکس خریدے تین ہزار کے" → purchase, black box, qty 10, Rs 3000, stock goes up.
- The core already understands "set price", "change stock" and questions ("aaj ka munafa batao").
- Edit or delete a saved entry; week report; who owes money; credit given and paid back.

## What is broken (the real reasons it feels like "only sale works")
| # | Problem | Proof | Effect |
|---|---|---|---|
| B1 | Price and stock commands keep the Urdu name | "بلیک کارپٹ کی قیمت بارہ سو کر دو" → item "بلیک کارپٹ", not "black carpet" | Saving makes a **second, fake product** instead of changing the real one |
| B2 | Stock question about a product is not understood | "بلیک کارپٹ کتنے باقی ہیں" → "unsupported" | Can't ask "how many left" |
| B3 | Products have no cost price | Profit only comes from a past purchase entry | Profit shows "unknown" for every demo product |
| B4 | "800" means each or total? | "5 mats 800" saves Rs 800 total | If he meant 800 each, the sale is Rs 3,200 short |
| B5 | Products page is read-only | No add, no edit, no restock button | Can't add a product or fix a price without voice |
| B6 | Catalog parse wrongly runs on commands | Typed "price 1200 kar do" in the sheet → sale, qty 1200 | Confusing card if a command reaches the entry sheet |

## What a real shop POS needs, and what we build (in order)
Must (core loop, fits the time):
1. **Fix B1, B2, B6** — every command (price, stock, question) goes through the same sound matching as
   sales, so "بلیک کارپٹ" always means the product "black carpet". If no product matches, say so and offer
   to add it; never make a duplicate silently.
2. **Each vs total (B4)** — if the number said equals the product's price, or the word "each/فی/wala" is used,
   total = qty × price. Otherwise it is the total. The card shows "5 × 800 = 4,000" so he sees which one.
3. **Cost price and profit (B3)** — product gets a cost price. Demo products are seeded with one.
   A purchase updates the cost. Profit per sale = sale amount − qty × cost. Today shows profit, not "unknown".
4. **Products page you can use (B5)** — tap "+ Add product" (name, sale price, cost price, stock); tap a product
   to change price, cost, or restock (+N). Same changes by voice: "black carpet ki qeemat 1200 kar do",
   "red mat ka stock 20 kar do", "10 white bucket aaye".

Should (only if Must is done and tested by 04:25):
5. **Daily report** — today: sales, cost, profit, expenses, money left; best seller; items running low
   (5 or fewer); stock value at cost. Same numbers by voice ("aaj ka hisaab batao").

Cut (say no, and why):
- **Customer demographics** — we never ask who the customer is (age, area). Showing it would be made-up data,
  which breaks rule 6. Honest version: "who owes money" already exists; busiest hour is possible later.
- Receipts/printing, barcode scanning, multiple shops, GST/tax, returns, discounts — not in 75 minutes.

## Chunks (each: build, test, browser check, commit, push)
| Chunk | Work | Files | Time |
|---|---|---|---|
| P1 | Commands use sound matching; no duplicate products; stock question works | `pos/index.ts`, `pos/intent.ts`, `pos/report.ts`, `catalog-match.ts`, tests | 20 min |
| P2 | Each vs total; card shows qty × price | `catalog-match.ts`, `EntrySheet.tsx`, tests | 10 min |
| P3 | Cost price on products; profit from cost | `store.ts` (Product gets `cost`), `ledger.ts`, demo seed, tests | 15 min |
| P4 | Products page: add, edit price/cost, restock | `ProductsView.tsx`, new small sheet, `strings.ts` | 20 min |
| P5 | Daily report panel (should) | `ReportView.tsx`, `ledger.ts` | 10 min |
| QA | Every flow in the browser at 360×640, Urdu and English | — | 10 min |

## Risks
- Adding `cost` changes the Product shape that Codex also owns. It is optional, so old data still loads.
  Needs a note in `docs/CORE-NOTES.md`.
- Sound matching on commands can pick the wrong product if two names sound alike. The confirm card always
  shows the English product name before anything is saved.
- If P1–P4 run late, P5 is dropped, not squeezed.

## Decisions for Raja
1. When he says "5 mats 800": he means **800 each** if 800 is the mat's price, otherwise 800 total. OK?
2. Drop "demographics" and show best seller + low stock + stock value instead. OK?
3. Go ahead with P1 → P4 now, P5 only if time allows?

## Added 03:35 — Raja's decisions
- Plan approved: P1 → P4 now, P5 if time allows. "800" = each when it matches the product price.
- **SKU names are always stored in English.** "kala carpet", "کالا کارپٹ", "black carpet" all save as
  "black carpet". Add a meaning list for common shop words: kala/کالا→black, laal/لال→red, safed/سفید→white,
  neela/نیلا→blue, hara/ہرا→green, peela/پیلا→yellow, chhota→small, bara→big, dabba/ڈبہ→box, botal→bottle,
  balti→bucket, qaleen→carpet, chatai→mat. A product said in Urdu that matches nothing is not saved
  under an Urdu name: the app asks for the English name.

## The AI agent (Raja: "the person says it, the agent does it")
Goal: the shopkeeper never operates a POS. He speaks; an agent understands and makes the change.

The agent has a fixed set of **tools** it can use, each one a real change in the app:
`record_sale`, `record_purchase`, `record_expense`, `give_credit`, `receive_credit`,
`add_product`, `set_price`, `set_cost`, `set_stock`, `add_stock`, `ask` (questions and reports), `undo_last`.
Every change shows one confirm card ("Set black carpet price to Rs 1,200?") and is done on "haan" or a tap.

Brain options (the part that turns words into a tool call):
| Option | Offline | Works by 04:45 | Honest risk |
|---|---|---|---|
| A. Rules + sound matching (what we have, cleaned into the tool layer) | Yes | Yes | Not a language model; we must call it "on-device agent", not "LLM" |
| B. Small LLM in the browser (e.g. Qwen 0.5B, ~400 MB) | Yes | No | 400 MB download, slow on a 2-3 GB phone, weak Urdu at that size, untested |
| C. Cloud LLM API | No | Maybe | Needs a server and a key; breaks "fully offline" and the static-export design |

Recommendation: **A now, built so B can plug in later.** The tool layer is the real agent; the brain is
swappable. In the pitch: "today the brain is rules on the phone; the next step is a small on-device model."

## 03:35 — Raja chose B: small offline LLM as the agent's brain
Build (safe for the table):
1. **Tool layer first** (P1–P4): the actions the agent can call, each with a confirm card. Needed in every option.
2. **LLM brain**: Qwen2.5-0.5B-Instruct (ONNX, onnx-community, ~480-510 MB) run by `@huggingface/transformers`
   (already installed) in its own Web Worker. Input: the heard sentence + the product list. Output: one JSON
   tool call, e.g. `{"tool":"set_price","item":"black carpet","price":1200}`. The app checks it (tool exists,
   product exists, numbers valid) before showing the confirm card.
3. **Rules stay as the backup**: used when the model is not downloaded yet, is still loading, takes over 6 s,
   or returns bad JSON. The card says which brain answered ("AI" or "quick rules"), so the demo never stalls.
4. Model downloads once from Hugging Face on first use ("Download AI brain, 480 MB" button with progress),
   then the browser keeps it and it works offline. It is NOT shipped inside the app or the repo.

Gate (spike, 15 min, before wiring): 10 test sentences (sale, purchase, price, stock, question, kala carpet).
Pass = 7/10 correct tool calls and under ~5 s each on this laptop. Fail → keep the LLM as an "experimental"
toggle, rules stay the default, and the pitch says so honestly.

Honest claims only: model size, measured time per command, measured accuracy on our 10 sentences, and that
cheap phones may be too slow (not tested on a phone).

---
# BUILD STEPS FOR THE NEXT MODEL (Sonnet) — written 03:40 PKT by Opus
Read this whole file first. Raja approved everything above. Freeze 04:45, submit 05:30.
Rules: commit + push to `main` after EACH step (`git push origin main` and `git push origin main:core`).
Run `npx tsc --noEmit` and `npx vitest run` before every commit (141 tests passed at c3d566f).
Report to Raja in plain English, under 100 words, always with http://localhost:3000/app.
Never claim an accuracy number that was not measured.

## Facts found by probing the real parser (03:30)
- `parsePosIntent` (src/lib/pos/intent.ts) already returns `set_price`, `adjust_stock` (mode add/set), `query`,
  `record_entry`. The session is `createPosSession` in src/lib/pos/index.ts; page.tsx calls `pos.handle(text, source)`.
- BUG: those intents keep the Urdu item ("بلیک کارپٹ"), so `setProductPrice/setProductStock` create a duplicate product.
- BUG: `record_entry` pending input (saved on voice "haan") also keeps the Urdu item; only the on-screen card
  re-parses with `parseWithCatalog`.
- BUG: "بلیک کارپٹ کتنے باقی ہیں" → `unsupported`.
- `parseWithCatalog` must NOT be applied to commands: "black carpet ki price 1200 kar do" → sale qty 1200.
- Matcher: src/lib/catalog-match.ts — `findProductIn(text, products)`, `matchItem(item, products)`, `soundKey()`
  uses `URDU_MEANING` (Urdu word → English word). Store: src/lib/store.ts (`listProducts`, `getProduct`,
  `setProductPrice`, `setProductStock`, `adjustStock`; a purchase adds stock, a sale removes it).

## Step 1 (P1) — English names everywhere, no duplicates (~20 min)
In src/lib/pos/index.ts `handle()`:
- Load `const products = await listProducts()` once per call.
- For `set_price`, `adjust_stock`, `query` with an item: `const hit = matchItem(item, products)`.
  Found → use `hit.item` (English). Not found → if the item has Urdu letters (/[؀-ۿ]/) reply clarification
  "I don't have <item>. Add it on the Products page with its English name." and set nothing; if Latin letters,
  allow it (new English product).
- For `record_entry`: if `findProductIn(text, products)` hits, use `parseWithCatalog(text, products)` instead of
  `intent.entry` before `catalogTotal`/`entryInput`, so the voice-confirmed save stores the English name.
- If intent is `unsupported` and text has kitne/kitna/کتنے/کتنا/baaki/باقی/bache/بچے and a product matches →
  treat as `query` metric "stock" for that product.
- In catalog-match.ts add meaning words (Urdu AND Roman): kala/کالا/کالی→black, laal/لال→red, safed/سفید→white,
  neela/نیلا→blue, hara/ہرا→green, peela/پیلا→yellow, dabba→box, botal→bottle, balti→bucket, qaleen→carpet,
  chatai/چٹائی→mat. Roman words need a lookup in `soundKey` for Latin too (lowercase key).
- Tests (tests/pos.test.ts or tests/catalog-match.test.ts): price command updates "black carpet" (no new product);
  "kala carpet do beche do hazaar" → black carpet; stock question answers for black carpet; Urdu unknown item is refused.

## Step 2 (P2) — each vs total (~10 min)
In `parseWithCatalog`: if qty > 1 and the spoken amount equals `named.price`, or the text has each/har/fi/فی/والا,
total = qty × amount and unitPrice = amount. Otherwise the amount is the total. EntrySheet shows "5 × 800 = 4,000"
(find the stock line "In stock N → After this M" in src/components/app/EntrySheet.tsx and add the line near it).
Test: "پانچ ریڈ میٹ بیچے چھ سو" (red mat price 600) → total 3000; "پانچ ریڈ میٹ بیچے ڈھائی ہزار" → 2500.

## Step 3 (P3) — cost price and profit (~15 min)
- store.ts `Product` gets optional `cost?: number | null`; add `setProductCost(item, cost)`; a purchase entry with
  unitPrice sets cost. Note the shape change in docs/CORE-NOTES.md (optional field, old data still loads).
- `DEMO_PRODUCTS` gets cost (about 65% of price: carpet 650, black box 220, 4 liter box 300, steel bottle 520,
  red mat 380, white bucket 190). page.tsx seed (around line 100) also calls `setProductCost`.
- ledger.ts `saleProfits(entries)` takes an optional product cost map as fallback when no purchase is known;
  ReportView/TodayView pass it (use `useProducts`). Profit must stop showing "unknown" for demo products.

## Step 4 (P4) — Products page you can use (~20 min)
src/components/app/ProductsView.tsx: "+ Add product" button and tap a row → a small sheet (reuse Sheet.tsx) with
English name, sale price, cost price, stock, and "+ Restock" quantity. Save calls setProductPrice / setProductCost /
setProductStock / adjustStock. All labels in src/content/strings.ts (en + ur). 48px targets, 360×640.

## Step 5 — AI brain (Raja chose a small offline LLM) — only after Steps 1–4 are pushed
Spike status at 03:40: `node scratchpad/llm/spike.cjs int8` was downloading Qwen2.5-0.5B-Instruct int8 (~512 MB)
in the background (log: /private/tmp/claude-501/s/769946410122/scratchpad/llm/run1.log, prints PASS/FAIL per
sentence and "score N / 10"). The script holds the system prompt and 10 test sentences; reuse it.
- If score ≥ 7/10 and under ~5 s each: add src/lib/agent/llm.worker.ts (transformers.js `pipeline("text-generation",
  "onnx-community/Qwen2.5-0.5B-Instruct", {dtype:"int8"})`, same prompt) + src/lib/agent/brain.ts that returns
  one validated tool call (tool name known, item in products, numbers safe integers) or null after 6 s.
  In `handle()`: try the LLM first when loaded, map its tool call to the existing Pending kinds, fall back to
  `parsePosIntent` on null. A "Download AI brain (512 MB)" button with progress in the Report/device panel;
  never auto-download. The card says "AI" or "quick rules".
- If score < 7/10 or too slow: do NOT wire it as default. Tell Raja the measured score and time; offer it as an
  "experimental" toggle or leave it for the pitch as next step.
- Model files are NOT committed (no public/models for it); the browser caches them after first download.

## Step 6 — QA + docs (by 04:45)
Browser at http://localhost:3000/app, 360×640: sale, purchase (stock up), price change (no duplicate product),
stock set, "kitne baaki", kala carpet, each vs total, add product, restock, profit on Today, Urdu toggle.
Then update HANDOFF.md, README, docs/SUBMISSION.md honestly (sound matching, agent tools, LLM only if wired and
measured). Deploy only with Raja's yes. Shut down the dev server at the end.

## 03:45 — result of the small-LLM test (Qwen2.5-0.5B-Instruct int8, spike.cjs, 10 sentences)
- Score: **0 / 10** correct tool calls. Speed was fine (about 1.5 s per sentence) but the answers were invented tools
  and items ("set_sales", "beach ball"). A 0.5B model with a short prompt does not understand Urdu or Roman Urdu shop talk.
- Decision: **the LLM is NOT wired into the app.** The "agent" is the rule-based command layer
  (`src/lib/pos`) that maps speech to a fixed set of tools (sale, purchase, price, stock, credit, questions), with one
  confirm card before any change. Do not claim an LLM in the UI, README or Devpost.
- If time remains later: try a bigger model (Qwen2.5-1.5B, ~1 GB) or a cloud API behind a "needs internet" toggle.
