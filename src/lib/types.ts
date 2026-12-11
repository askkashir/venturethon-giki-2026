// Shared contracts between the UI (Claude, branch main) and the core (Codex, branch core).
// Owned by Claude. Do not change a type without a note in docs/CORE-NOTES.md and Raja's OK.

/** What kind of money movement an entry records. */
export type EntryType =
  | "sale" // sold something: money in
  | "purchase" // bought stock: money out
  | "expense" // rent, electricity, transport: money out
  | "credit_given" // gave goods or cash on credit (udhaar): someone owes us
  | "credit_received"; // someone paid back credit: money in

export const ENTRY_TYPES: readonly EntryType[] = [
  "sale",
  "purchase",
  "expense",
  "credit_given",
  "credit_received",
];

/** A saved ledger line. Amounts are whole rupees. */
export interface Entry {
  id: string; // crypto.randomUUID()
  type: EntryType;
  item: string | null; // "suit", "dupatta", "kiraya"; null if not said
  qty: number | null; // 3
  unit: string | null; // "kg", "meter", "darjan", or null for pieces
  unitPrice: number | null; // price of one unit, if said or derivable
  total: number; // rupees for the whole entry
  party: string | null; // person's name for credit entries ("Ahmed")
  heardText: string; // the raw transcript or typed text this came from
  source: "voice" | "typed" | "sample";
  createdAt: number; // epoch ms
}

/** A new entry before it is saved: id and createdAt are added by the store. */
export type NewEntry = Omit<Entry, "id" | "createdAt">;

/**
 * Options for store.addEntry (contract change approved by Raja, 12 Dec 02:05 PKT).
 * createdAt lets the UI seed a labelled demo week; only ever used with source "sample".
 * The store clamps it to now at most, so nothing can be dated in the future.
 */
export interface AddEntryOptions {
  createdAt?: number; // epoch ms; default Date.now()
}

/** Fields of an entry the parser can fill. */
export type ParsedFields = Pick<Entry, "type" | "item" | "qty" | "unit" | "unitPrice" | "total" | "party">;

/** Output of parseUtterance. The UI shows a confirm card and asks for `missing` fields. */
export interface ParseResult {
  fields: { [K in keyof ParsedFields]: ParsedFields[K] | null };
  missing: Array<keyof ParsedFields>; // required fields the parser could not find
  confidence: number; // 0..1, rough; below 0.5 the UI asks the user to check
  heardText: string; // input text, unchanged
  ms: number; // time the parse took
}

/** Money for one day (or any range). */
export interface DaySummary {
  date: string; // YYYY-MM-DD, local time
  moneyIn: number; // sales + credit received
  moneyOut: number; // purchases + expenses
  left: number; // moneyIn - moneyOut
  profit: number | null; // sales minus known cost of those items; null if no cost known
  creditGiven: number; // udhaar handed out that day (not counted in moneyOut)
  entryCount: number;
}

export interface ItemProfit {
  item: string;
  qtySold: number;
  revenue: number;
  profit: number | null; // null if no purchase cost known for this item
}

export interface CreditBalance {
  party: string;
  owed: number; // positive: they owe us
  lastAt: number; // epoch ms of last credit entry
}

export interface WeekReport {
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
  days: DaySummary[]; // 7 items, oldest first
  total: Omit<DaySummary, "date">;
  topItems: ItemProfit[]; // best first, max 5
  credit: CreditBalance[]; // largest owed first
}

/** Real, measured numbers for the device meter panel. Never fake values; null = not measured. */
export interface DeviceStats {
  modelName: string | null;
  modelMB: number | null; // size of model files downloaded
  modelCached: boolean; // model available offline
  heapMB: number | null; // JS heap used (performance.memory where available)
  lastTranscribeMs: number | null;
  lastParseMs: number | null;
  online: boolean;
  offlineReady: boolean; // service worker installed and app shell cached
}

export type ModelLoadState =
  | { status: "idle" }
  | { status: "downloading"; loadedMB: number; totalMB: number | null }
  | { status: "loading" } // compiling / warming up
  | { status: "ready" }
  | { status: "error"; message: string };

export interface TranscribeResult {
  text: string;
  ms: number;
}

export interface Sample {
  id: string;
  label: string; // short English label for the button, e.g. "Sold 3 suits"
  audioUrl: string; // /samples/01.wav
  expectedText: string; // transcript to use if the model is not ready
}
