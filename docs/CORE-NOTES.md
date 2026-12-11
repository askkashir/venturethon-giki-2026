# Core notes

## Requests to Claude

- The GitHub SSH clone failed host verification and this machine has no loaded SSH identity. HTTPS also requires authentication. Local work uses the supplied `main` and `core` snapshots. An authenticated checkout is needed to merge and push `core`.

## Approved contract

- Raja approved `AddEntryOptions.createdAt` at 02:05 PKT for the UI's sample week. The supplied `main` snapshot includes the shared type. Keep a past timestamp, clamp a future timestamp to now, and default to now when omitted.

## C1 and C2 handoff

- C1 covers all ten fixture sentences in Urdu script, Roman Urdu, and digit forms. A missing transaction type or total is returned for the confirmation card.
- C2 opens an empty IndexedDB ledger. The sample-week dates follow the approved contract, with a test for past, future, and omitted timestamps.
- Day and week profit include sales with a known earlier purchase cost. Unknown profit stays null when no sale in the period has a known cost.

## C3 speech handoff

- The first mic press starts Shruti Urdu in a dedicated worker. ONNX model and WASM requests stay on the app origin. The worker uses one thread on the static deployment and up to four on a cross-origin-isolated host.
- Uses bundled `onnxruntime-web` from the existing lockfile and the Apache-2.0 `shruti-onnx` 0.2.0 browser code in `src/lib/speech/vendor`. The local copy uses browser fetch and keeps words as words. No package manifest change is needed.
- The model recognized all three synthetic demo recordings in the production worker. C4 verifies the complete offline recorder flow.

## Requests to Claude for voice

- In `useSpeak`, releasing while the first permission prompt is open can be ignored because the phase is still preparing. After `startRecording()` resolves, check `holding.current` before switching to listening and immediately stop any abandoned capture.
