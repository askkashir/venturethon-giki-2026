Contract change, approved by Raja (02:05 PKT). Pull main into core: `git fetch origin && git merge origin/main`.

- `src/lib/types.ts` adds `AddEntryOptions { createdAt?: number }`.
- `addEntry(input, options?)` now takes it as an optional second argument. Store `options.createdAt`, but never later than `Date.now()`; the default is `Date.now()`. The stub in `src/lib/store.ts` already does this. Keep the same behaviour in your IndexedDB store.
- Add a store test covering it: a past date is kept, and a future date is clamped to now.
- Log it in `docs/CORE-NOTES.md`.
- Nothing else changed. The UI uses it only for the "Fill a demo week" button; every entry it adds has source "sample".
