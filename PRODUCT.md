# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: a small shopkeeper at the counter in Pakistan (cloth shop, kiryana, market stall).
Phone in one hand, a customer waiting, a few seconds per sale. Keeps no written records today,
or notes only credit. Secondary: home sellers (crochet, clothes sold on WhatsApp) who record
at the end of the day. At the event, judges who do not read Urdu use the app at the table.

## Product Purpose
Bolta Khata ("the talking ledger"): hold one button, say in Urdu what was sold, bought, spent
or given on credit; the app turns it into a ledger entry, the shopkeeper confirms, and it is
saved on the phone. A simple report shows money in, money out, what is left, profit, and who
owes money. Success: recording a sale by voice is faster than typing it, with no internet.

## Positioning
Speech is understood on the device by a small Urdu speech model running in the browser.
No internet, no account, no cost per use, and the entries never leave the phone.

## Operating Context
Busy shop counter, daylight or shop tube light, noise, interruptions. Cheap Android phones
(360 x 640, 2-3 GB RAM). The shopkeeper's world already has a paper khata (ledger register)
for credit. At the event: a laptop and phones at a table, judges trying it in under 60 s.

## Capabilities and Constraints
- Three app screens: Today (totals, entries, hold to speak), Confirm (check the entry, save
  or redo), Hisaab (week report, top items, who owes you, clear my data).
- Entry types: sale, stock bought, expense, credit given, credit received.
- "Type instead" and "Try a sample" always work when the mic or model fails.
- Static web app, no server; first-load JS for `/app` under ~150 KB.
- English is the default UI language (Raja, 12 Dec); Urdu one tap away. Speech is Urdu.
- Out of scope: accounts, sync, inventory, tax, multiple shops, online AI.

## Brand Commitments
Name: Bolta Khata (working name). Voice: a helpful local person, short and plain.
Must not feel busy and must not look like a toy (Raja, 12 Dec).

## Evidence on Hand
- Speech model test with real measured numbers: `docs/spike-offline-speech.md`.
- Test sentences: `docs/test-sentences.md`. Demo sample clips: to be recorded.
- No real user test yet; no testimonials. Never invent users, quotes or savings figures.

## Product Principles
1. One main action per screen: speak.
2. Never guess money: ask for a missing amount instead of inventing it.
3. Offline is the normal state, not an error.
4. Every number shown is real or labelled as demo.

## Accessibility & Inclusion
WCAG AA contrast, touch targets 48 px or more, visible focus, reduced motion respected,
icons always with a text label, screen-reader labels in English and Urdu. Low-literacy users:
numbers and colour carry meaning, never colour alone.
