# Submission drafts

Every claim here must be true of the app at submission time. Items marked **[CHECK]** depend
on work still in progress (real speech, parser, offline). Confirm or cut them before submitting.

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
  internet after the first load. **[CHECK: depends on the speech worker and service worker]**
- **Affordability:** a free web page. No install, no account, no subscription.
- **Digital literacy:** one big button, one confirm card.

### Value (tested or estimated)
- **Tested (laptop, speech test, Chrome on an 8-core Apple-silicon Mac):**
  - The model is 32 MB; with the speech engine the one-time download is 47 MB.
  - About 0.20 s to turn a 2.6 s clip into text.
  - With the CPU slowed 6 times, about 1.7 s for the same clip.
  - Numbers were heard right in 10 of 12 shop sentences. These were spoken by a computer voice,
    not by real shopkeepers.
- **Not tested:** memory on a 2-3 GB phone (the browser tab used about 1.8 GB on the Mac, so it
  may not fit); real shopkeeper voices; noise; accents.
- **Estimated or not measured yet:** seconds to record one sale by voice versus typing.
  `[FILL IN: tested with a real shopkeeper, or label as an estimate, or cut this line]`

### How it works
1. Hold the button and speak. The browser records 16 kHz audio.
2. A Web Worker runs the Shruti Urdu speech model (ONNX, `onnxruntime-web`) on the phone and
   returns Urdu text. **[CHECK: in progress]**
3. A rule-based parser turns the text into a ledger entry: type, item, quantity, amount, name.
   It understands Urdu number words ("paintaalees sau" is 4,500). It asks when the amount is
   missing instead of guessing. **[CHECK: in progress]**
4. A confirm card shows the result. The shopkeeper fixes anything wrong and taps "Theek hai".
5. The entry is saved in IndexedDB on the phone. The report shows money in, money out, what is
   left, profit where a cost is known, and who owes credit.
6. A service worker caches the app so it opens with no internet. **[CHECK: in progress]**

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
