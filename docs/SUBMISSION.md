# Submission drafts

The implemented app uses local speech recognition and deterministic POS commands. Verification and
limitations are recorded in docs/CORE-NOTES.md. Public deployment and final submission remain separate steps.

Live URL: `[LIVE URL: add after deploy]`   Repo: `[GITHUB URL: add when public]`

## Devpost

### Who
Small shopkeepers and home sellers in Pakistan: cloth shops, market stalls, women who sell
crochet or stitched suits from home. Many keep no written records, or note only credit. At the
end of the week they cannot say how much they earned.

### Barrier
- **Language and literacy:** they speak Urdu. Typing in a ledger app is slow or not possible
  for them. Bolta Khata takes speech in Urdu.
- **Connectivity:** the speech model runs on the phone, so recording a sale needs no
  internet after the first load.
- **Affordability:** a free web page. No install, no account, no subscription.
- **Digital literacy:** one big button, one confirm card.

### Value (tested or estimated)
- **Tested on an Apple-silicon Mac with production Chrome:** offline reload, model initialization,
  actual inference of three synthetic WAVs, and saved catalog/pricing persistence with networking disabled.
- Voice payload: 32,289,205 bytes of model/metadata plus 14,873,590 bytes of runtime, about 47.16 MB total.
  Three synthetic samples took 309, 223 and 207 ms end to end in a normal run. A 4x page CPU setting gave
  318, 229 and 223 ms, but it does not prove the worker itself was throttled. These are laptop timings.
- Mobile-size browser workflow verified: a default markup suggestion, actual sale profit/loss percentages,
  warned below-cost sales, weighted stock costs, cross-tab live updates, expenses and credit queries, and Urdu RTL.
- **Not tested:** physical budget-phone memory/performance, real shopkeeper voices, noise or accents.
  No real-speaker accuracy rate or time-saving estimate is claimed.

### How it works
1. Hold the button and speak. The browser records 16 kHz audio.
2. A Web Worker runs the Shruti Urdu speech model (ONNX, `onnxruntime-web`) on the phone and
   returns Urdu text.
3. A rule-based parser turns the text into a ledger entry: type, item, quantity, amount, name.
   It understands Urdu number words ("paintaalees sau" is 4,500). It asks when the amount is
   missing instead of guessing.
4. A confirm card shows the result. The shopkeeper fixes anything wrong and taps "Theek hai".
5. The entry is saved in IndexedDB on the phone. The report shows money in, money out, what is
   left, profit where a cost is known, and who owes credit.
6. A service worker caches the app so it opens with no internet.

Nothing leaves the device. There is no server, no account and no API key. A "Clear my data"
button wipes the ledger on shared phones.

### Cost per use
Rs 0. The phone does the work. There is a one-time download of about 47 MB for the voice
(a 32 MB model plus 15 MB of onnxruntime-web wasm).

### Built with
Next.js, TypeScript, Tailwind CSS, `onnxruntime-web`, the Shruti Urdu model (Apache-2.0),
IndexedDB (`idb`), Vitest, GSAP and Lenis (showcase page only), Vercel.

## Station card

- **Problem (one sentence):** Small shopkeepers in Pakistan keep no written records because
  typing in a ledger app is slow in Urdu, and they have no idea how much they earn.
- **How to use (one sentence):** Hold the big button and say a sale in Urdu, or tap "Try a
  sample", then check the card and tap "Theek hai".
- **Known weakness:** The speech model sometimes mishears words and names, and we have not
  proven it fits in the memory of a 2-3 GB phone, so every entry goes through a confirm card.
- **Credits:** Shruti Urdu speech model (Apache-2.0); ONNX Runtime Web; Noto Nastaliq Urdu
  font; Next.js, React, Tailwind CSS, idb, GSAP, Lenis, Vitest.
