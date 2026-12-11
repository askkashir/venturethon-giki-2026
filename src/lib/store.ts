// STUB (Claude): in-memory store with two demo entries so the UI has data.
// Codex replaces with IndexedDB via `idb` (db "bolta-khata", store "entries", index on
// createdAt). Keep every signature. All functions are async; subscribe fires after any change.
import type { AddEntryOptions, Entry, NewEntry } from "./types";

let entries: Entry[] = [
  {
    id: "demo-1",
    type: "sale",
    item: "suit",
    qty: 3,
    unit: null,
    unitPrice: 1500,
    total: 4500,
    party: null,
    heardText: "teen suit beche, paintaalees sau ke",
    source: "sample",
    createdAt: Date.now() - 60 * 60 * 1000,
  },
  {
    id: "demo-2",
    type: "expense",
    item: "kiraya",
    qty: null,
    unit: null,
    unitPrice: null,
    total: 1500,
    party: null,
    heardText: "dukaan ka kiraya pandrah sau",
    source: "sample",
    createdAt: Date.now() - 30 * 60 * 1000,
  },
];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((cb) => cb());

export async function addEntry(input: NewEntry, options: AddEntryOptions = {}): Promise<Entry> {
  const now = Date.now();
  const createdAt = Math.min(options.createdAt ?? now, now);
  const entry: Entry = { ...input, id: crypto.randomUUID(), createdAt };
  entries = [entry, ...entries];
  emit();
  return entry;
}

export async function updateEntry(id: string, patch: Partial<NewEntry>): Promise<Entry> {
  const current = entries.find((e) => e.id === id);
  if (!current) throw new Error(`Entry ${id} not found`);
  const updated = { ...current, ...patch };
  entries = entries.map((e) => (e.id === id ? updated : e));
  emit();
  return updated;
}

export async function deleteEntry(id: string): Promise<void> {
  entries = entries.filter((e) => e.id !== id);
  emit();
}

/** Entries with from <= createdAt < to (epoch ms), newest first. No args = all. */
export async function listEntries(from = 0, to = Number.MAX_SAFE_INTEGER): Promise<Entry[]> {
  return entries
    .filter((e) => e.createdAt >= from && e.createdAt < to)
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** "Clear my data" for shared phones: deletes every entry on this device. */
export async function clearAll(): Promise<void> {
  entries = [];
  emit();
}

/** Calls cb after every change. Returns an unsubscribe function. */
export function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
