# Spike: offline speech-to-text in the browser (Urdu shop sentences)

Measured 12 Dec 2026 on an 8-core Apple-silicon Mac, real Chrome for Testing, models served locally (no network). Anything not listed as measured was **not measured**.
Test audio: Raja's recordings do not exist yet, so I used (a) 8 shop sentences from `test-sentences.md` spoken by the macOS **Hindi TTS voice** (synthetic, clean, not a real shopkeeper), and (b) 11 FLEURS ur_pk test clips with numbers (real people, news-style text).

## Results

| Model | License | Download MB | Load s | Peak memory MB (one renderer process / whole browser) | s per clip, normal | s per clip, 6x throttle | WER shop / FLEURS | Numbers correct shop / FLEURS | Script |
|---|---|---|---|---|---|---|---|---|---|
| **Shruti Urdu** (4-bit ONNX) | Apache-2.0 | 32 | 8.1 | 1809 / 2654 | 0.20 (2.6 s clip), 0.64 (9 s clip) | 1.7 (2.6 s clip), 5.6 (9 s clip), 1 thread; load 53 s | 20% / 44%* | 10 of 12 / 13 of 14 | Urdu script, numbers as Urdu words, English words in Latin letters |
| Whisper tiny int8 | Apache-2.0 (card unlabeled) | 41 | 1.1 | 1469 / 2308 | 0.61 / 1.99 | 9.0 (3 shop clips, 1 thread; load 4.8 s) | 69% / 362% (loops) | 4 of 12 / 2 of 14 | Urdu script, garbled |
| Whisper base int8 | Apache-2.0 | 77 | 1.2 | 1466 / 2204 | 1.18 / 2.16 | 19.1 (3 shop clips, 1 thread; load 5.6 s) | 69% / 112% | 3 of 12 / 4 of 14 | Urdu script, numbers often as digits |
| Whisper small int8 | Apache-2.0 | ~250 | not measured | not measured | not measured | not measured | not measured | not measured | model file failed to load (incomplete download); no time to retry |
| Urdu fine-tuned Whisper tiny/base, MMS | n/a | n/a | not measured | | | | | | exist on Hugging Face but no ONNX export found; MMS-1b too big |

*FLEURS references write numbers as digits, Shruti writes them as words, so its FLEURS WER is inflated. Memory: "whole browser" includes a ~0.9 GB idle browser baseline. Throttle run used 1 thread; CDP throttling may not slow extra worker threads, so it was done single-threaded. Shruti int8 build (53 MB): not measured.

## Raw Shruti transcripts (exactly as output, normal run)

| Said (expected) | Shruti output |
|---|---|
| teen suit beche, paintaalees sau ke | `تین سود بیچے پینتالیس سو کے` |
| dukaan ka kiraya diya, pandrah hazaar | `دکان کا کرایہ دیا پندرہ ہزار` |
| bijli ka bill diya, do hazaar teen sau | `بجلی کا bill دیا دو ہزار تین سو` |
| chaar topiyan becheen, dedh sau ki ek | `چار ٹوپیا بیچی دیر سو کی ایک` (wrong: "dedh" heard as "دیر") |
| Ahmed ne paise wapas diye, hazaar rupay | `الحمد نے پیسے واپس دیے ہزار روپئے` (name wrong, number right) |

Other Shruti slips: "suit" spelled `سود`; "dhai hazaar" came out `دھائی ہزار` (right sound, unusual spelling); "Ahmed" came out `عامر`. Whisper tiny on the same dedh-sau line: `دے سوکہ ایک`; base on "Ahmed ne paise wapas diye": `آدمادنی پیسی باپس دی حزار روپے`.

## Recommendation

**Use Shruti Urdu.** It is the only candidate that is both small (32 MB) and accurate on spoken numbers: it got the number words right in 10 of 12 shop cases and 13 of 14 FLEURS cases, against 3-4 of 12 for Whisper tiny/base, and it is faster. Output is Urdu script with numbers as words, so the parser needs an Urdu number-words-to-digits step (hundreds, hazaar, "saarhe", "dhai", "dedh", "paintaalees"-style irregular words) and fuzzy matching for item and person names. Keep the AI/LLM step to clean up names and spelling variants. Keep a typed-text fallback and the cached demo samples.

## Risks

- Not tested on real shopkeeper voices, phone microphones, noise or accents; the shop clips are clean synthetic speech. Re-test with Raja's recordings before trusting these numbers.
- Memory: the renderer process peaked at ~1.8 GB on Mac (whole browser 2.7 GB). That is likely too much for a 2-3 GB phone; the 53 MB int8 build is claimed to use less but I did not measure it. Treat budget-phone support as unproven.
- Speed at 6x throttle: load took 53 s and a 2.6 s sentence took about 1.7 s, so usable but slow to start; show a loading state and load the model ahead of use.
- Misheard words: "dedh" became "دیر", names get replaced. Totals could be wrong by a wrong number word, so show the parsed entry for confirmation.
- Shruti's training data lists FLEURS (the test set is normally held out, but I did not verify it).
- Model is 32 MB through onnxruntime-web, which also adds its own wasm files to the download; I did not measure that total.
- Cross-origin isolation headers were on during tests; multi-threading may be unavailable without them on Vercel (single-thread numbers above apply).
