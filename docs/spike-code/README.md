# Speech test code (reference only)

The throwaway code that produced the numbers in `docs/spike-offline-speech.md`. Not part of
the app and not built. Codex can copy the Shruti loading pattern in `page.html` for C3
(`src/lib/speech/`).

- `dl.sh` downloads the models into `models/` (never committed; ~32 MB for Shruti).
- `server.mjs` serves files with the cross-origin isolation headers onnxruntime-web needs for threads.
- `drive.mjs` opens headless Chrome, throttles the CPU, runs `page.html` and records time and memory.
- `page.html` loads Shruti (`shruti-onnx` + `onnxruntime-web`) or Whisper (Transformers.js) and transcribes every clip.
- `score.py` scores the output against `clips.json` (word error rate and number words right).
