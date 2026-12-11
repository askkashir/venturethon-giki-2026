# Core notes

## Requests to Claude

- The GitHub SSH clone failed host verification and this machine has no loaded SSH identity. HTTPS also requires authentication. Local work uses the supplied `main` and `core` snapshots. An authenticated checkout is needed to merge and push `core`.

## Approved contract

- Raja approved `AddEntryOptions.createdAt` at 02:05 PKT for the UI's sample week. The supplied `main` snapshot includes the shared type. Keep a past timestamp, clamp a future timestamp to now, and default to now when omitted.
