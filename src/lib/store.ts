import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { AddEntryOptions, Entry, NewEntry } from "./types";

interface LedgerDatabase extends DBSchema {
  entries: {
    key: string;
    value: Entry;
    indexes: { createdAt: number };
  };
}

let opening: Promise<IDBPDatabase<LedgerDatabase>> | undefined;
const listeners = new Set<() => void>();

function database(): Promise<IDBPDatabase<LedgerDatabase>> {
  opening ??= openDB<LedgerDatabase>("bolta-khata", 1, {
    upgrade(db) {
      db.createObjectStore("entries", { keyPath: "id" }).createIndex("createdAt", "createdAt");
    },
    terminated() {
      opening = undefined;
    },
  }).catch((error: unknown) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

function emit(): void {
  for (const callback of listeners) {
    try {
      callback();
    } catch (error) {
      queueMicrotask(() => { throw error; });
    }
  }
}

export async function addEntry(input: NewEntry, options: AddEntryOptions = {}): Promise<Entry> {
  const now = Date.now();
  const createdAt = Math.min(options.createdAt ?? now, now);
  const entry: Entry = { ...input, id: crypto.randomUUID(), createdAt };
  const db = await database();
  await db.add("entries", entry);
  emit();
  return entry;
}

export async function updateEntry(id: string, patch: Partial<NewEntry>): Promise<Entry> {
  const db = await database();
  const transaction = db.transaction("entries", "readwrite");
  const current = await transaction.store.get(id);
  if (!current) throw new Error(`Entry ${id} not found`);
  const updated = { ...current, ...patch, id: current.id, createdAt: current.createdAt };
  await Promise.all([transaction.store.put(updated), transaction.done]);
  emit();
  return updated;
}

export async function deleteEntry(id: string): Promise<void> {
  const db = await database();
  await db.delete("entries", id);
  emit();
}

/** Entries with from <= createdAt < to (epoch ms), newest first. No args = all. */
export async function listEntries(from = 0, to = Number.MAX_SAFE_INTEGER): Promise<Entry[]> {
  if (!(from < to)) return [];
  const db = await database();
  const entries = await db.getAllFromIndex("entries", "createdAt", IDBKeyRange.bound(from, to, false, true));
  return entries.reverse();
}

/** "Clear my data" for shared phones: deletes every entry on this device. */
export async function clearAll(): Promise<void> {
  const db = await database();
  await db.clear("entries");
  emit();
}

/** Calls cb after every change. Returns an unsubscribe function. */
export function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
