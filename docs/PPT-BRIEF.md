# Bolta Khata: brief for the slide deck

For: teammate building the PPT. Event: Venturethon (GIKI), theme "AI for the Next Billion", 12 Dec 2026.
Repo: https://github.com/askkashir/venturethon-giki-2026 (public deployment URL not set yet).

## One line
Bolta Khata is a voice ledger for small Pakistani shopkeepers. Hold a button, say in Urdu what you sold,
bought, spent or gave on credit, and the phone writes it down and adds it up, with no internet and no typing.

## The problem
Many small shopkeepers and home sellers keep no written records, or only note credit (udhaar). They cannot
say how much they earned this week. Most are more comfortable speaking Urdu than typing or reading English.

## Who it is for
Cloth shops, market stalls, and women who sell crochet or stitched suits from home.

## Barriers removed (use these as the slide headings)
- Language and literacy: speak Urdu instead of typing. English UI by default, Urdu one tap away.
- Connectivity: the speech model runs on the phone. After the first load, sales work with no internet.
- Affordability: a web page. No install, no sign-up, no subscription. After a one-time voice download of
  about 47 MB, each entry costs Rs 0.
- Digital literacy: one big button, then one card to confirm with "Theek hai" or "Dobara".

## How it works (the flow, in 5 steps)
1. Hold the button. The browser records the microphone as 16 kHz mono audio.
2. An on-device Urdu speech model (Shruti Urdu, ONNX, in a Web Worker) turns the audio into Urdu text.
3. A rule-based parser (not an LLM) reads the text: Urdu number words ("paintaalees sau" = 4,500),
   action words (becha, khareeda, kiraya, udhaar, wapas), units and names. It never guesses a missing amount.
4. A confirm card shows what was understood. The shopkeeper taps "Theek hai" or corrects it.
5. The entry is saved on the phone (IndexedDB). Totals and the report are worked out from saved entries.

## What the app does (screens)
- Today: money in, money out, what is left, and today's entries.
- Entries: full list, edit or delete.
- Products: stock, prices, cost, default markup, restocking. Sales show profit or loss.
- Report: week view.
- Demo: "Try a sample" plays a pre-recorded sentence through the same steps. "Type instead" is the fallback
  when the mic or model fails. Demo data is labelled as demo in the app.

## Measured numbers (say these, with the caveat)
Source: docs/spike-offline-speech.md, run on an 8-core Apple-silicon Mac in Chrome.
- Voice download: 47 MB (32 MB model, 15 MB speech engine).
- Speed: about 0.20 s for a 2.6 s clip. With the CPU slowed 6 times, about 1.7 s for the same clip.
- First load at 6 times slowed: 53 s.
- Accuracy: numbers heard right in 10 of 12 shop sentences.
- Memory: the browser tab used about 1.8 GB on the Mac.

## Honest limits (say these in the deck or Q&A)
- Memory on a 2-3 GB phone is not proven. We have not tested on a budget phone.
- Test sentences were spoken by a computer voice, not real shopkeepers. Real voices, phone mics, noise
  and accents are untested.
- The model gets some words wrong (e.g. "dedh" heard as another word). That is why every entry gets a confirm card.
- Urdu speech only. No cloud backup: clearing browser data loses the ledger.
- No LLM and no cloud AI are used. Do not describe the product as using one.

## Security (short slide, if asked)
A manual, medium-depth review using the guidance of the Cloudflare security-audit skill (not a penetration test).
Data stays on the device, stored as plain text (not encrypted). Amount cap of Rs 1 crore, text and recording limits,
security headers, narrow offline cache. Full report: docs/SECURITY-AUDIT.md.

## Credits
Shruti Urdu speech model (Apache-2.0); ONNX Runtime Web; Noto Nastaliq Urdu font; Next.js, React,
Tailwind CSS, idb, GSAP, Lenis, Vitest.

## Screenshots to use
- docs/screenshots/showcase-desktop.png (the showcase page)
- docs/screenshots/app-phone.png (the app, empty Today screen)
Still needed for the deck: a screenshot of the sample sentence and confirm card, and of a saved entry.
Capture these by hand in Chrome at phone width.

## Live demo
Run `/app` on your own phone once a deployment exists. Until then, `npm run dev` locally.

## Where the full text is
- docs/SUBMISSION.md: Devpost text (Who, Barrier, Value, How it works) and the station card.
- README.md: install steps and the full summary.
