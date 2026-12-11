import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from "idb";
import { normalizeLedgerItem } from "./parser";
import type { AddEntryOptions, Entry, NewEntry } from "./types";

export interface Product {
  id: string;
  item: string;
  price: number | null;
  /** What one costs the shop to buy; used for profit when no purchase is on record. */
  cost?: number | null;
  stock: number;
  createdAt: number;
  /** False until an actual stock count or purchase is recorded. */
  stockKnown?: boolean;
}

interface StockMovement {
  item: string;
  delta: number;
}

interface EntryStock {
  revision: number;
  movement?: StockMovement;
}

type StoredProduct = Product & { countedAtRevision?: number };

interface LedgerDatabase extends DBSchema {
  entries: {
    key: string;
    value: Entry;
    indexes: { createdAt: number };
  };
  products: {
    key: string;
    value: StoredProduct;
  };
  inventoryMetadata: {
    key: string;
    value: number;
  };
  stockMovements: {
    key: string;
    value: EntryStock;
  };
}

const stockStores = ["entries", "products", "inventoryMetadata", "stockMovements"] as const;
type StockTransaction = IDBPTransaction<LedgerDatabase, typeof stockStores, "readwrite">;

let opening: Promise<IDBPDatabase<LedgerDatabase>> | undefined;
const listeners = new Set<() => void>();

function database(): Promise<IDBPDatabase<LedgerDatabase>> {
  opening ??= openDB<LedgerDatabase>("bolta-khata", 2, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore("entries", { keyPath: "id" }).createIndex("createdAt", "createdAt");
      }
      if (oldVersion < 2) {
        db.createObjectStore("products", { keyPath: "id" });
        db.createObjectStore("inventoryMetadata");
        db.createObjectStore("stockMovements");
      }
    },
    blocking(_currentVersion, _blockedVersion, event) {
      (event.target as IDBDatabase).close();
      opening = undefined;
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

async function writeStock<T>(operation: (transaction: StockTransaction) => Promise<T>): Promise<T> {
  const db = await database();
  const transaction = db.transaction(stockStores, "readwrite");
  try {
    const result = await operation(transaction);
    await transaction.done;
    emit();
    return result;
  } catch (error) {
    try { transaction.abort(); } catch { /* An IndexedDB request can already have aborted it. */ }
    await transaction.done.catch(() => {});
    throw error;
  }
}

function productId(item: string): string {
  return normalizeLedgerItem(item).normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
}

function emptyProduct(id: string): StoredProduct {
  return { id, item: id, price: null, stock: 0, stockKnown: false, createdAt: Date.now() };
}

function withStockDelta(product: StoredProduct, delta: number): StoredProduct {
  const stock = product.stock + delta;
  if (!Number.isFinite(stock) || stock > Number.MAX_SAFE_INTEGER) {
    throw new Error("Stock quantity is too large.");
  }
  if (stock < -1e-9) throw new Error(`Insufficient stock for ${product.item}.`);
  return { ...product, stock: Math.max(0, stock), stockKnown: true };
}

function stockCandidate(entry: Entry): StockMovement | undefined {
  if (entry.source === "sample" || !entry.item || entry.qty === null || entry.qty <= 0 || !Number.isFinite(entry.qty)) {
    return undefined;
  }
  const item = productId(entry.item);
  if (!item) return undefined;
  if (entry.type === "purchase") return { item, delta: entry.qty };
  if (entry.type === "sale") return { item, delta: -entry.qty };
  return undefined;
}

async function replaceMovement(
  transaction: StockTransaction,
  revision: number,
  previous: StockMovement | undefined,
  candidate: StockMovement | undefined,
): Promise<StockMovement | undefined> {
  const products = transaction.objectStore("products");
  const oldProduct = previous && await products.get(previous.item);
  const newProduct = candidate && (oldProduct?.id === candidate.item ? oldProduct : await products.get(candidate.item));
  // A physical count already includes every movement recorded before it.
  const before = previous && revision > (oldProduct?.countedAtRevision ?? 0) ? previous : undefined;
  // A sale can still be recorded against an item whose opening stock is unknown.
  const next = candidate && revision > (newProduct?.countedAtRevision ?? 0) &&
    (candidate.delta > 0 || newProduct?.stockKnown) ? candidate : undefined;
  if (before && next && before.item === next.item && oldProduct) {
    await products.put(withStockDelta(oldProduct, next.delta - before.delta));
    return next;
  }
  if (before && oldProduct) await products.put(withStockDelta(oldProduct, -before.delta));
  if (next) await products.put(withStockDelta(newProduct ?? emptyProduct(next.item), next.delta));
  return next;
}

async function nextInventoryRevision(transaction: StockTransaction): Promise<number> {
  const metadata = transaction.objectStore("inventoryMetadata");
  const revision = (await metadata.get("revision") ?? 0) + 1;
  await metadata.put(revision, "revision");
  return revision;
}

function publicProduct({ countedAtRevision: _revision, ...product }: StoredProduct): Product {
  return product;
}

export async function listProducts(): Promise<Product[]> {
  const db = await database();
  return (await db.getAll("products")).map(publicProduct);
}

export async function getProduct(item: string): Promise<Product | undefined> {
  const id = productId(item);
  if (!id) return undefined;
  const db = await database();
  const product = await db.get("products", id);
  return product && publicProduct(product);
}

export async function setProductPrice(item: string, price: number): Promise<Product> {
  const id = productId(item);
  if (!id) throw new Error("Enter a product name.");
  if (!Number.isSafeInteger(price) || price < 0) throw new Error("Enter a valid price in whole rupees.");
  return writeStock(async (transaction) => {
    const products = transaction.objectStore("products");
    const product = { ...(await products.get(id) ?? emptyProduct(id)), price };
    await products.put(product);
    return publicProduct(product);
  });
}

export async function setProductCost(item: string, cost: number): Promise<Product> {
  const id = productId(item);
  if (!id) throw new Error("Enter a product name.");
  if (!Number.isSafeInteger(cost) || cost < 0) throw new Error("Enter a valid cost in whole rupees.");
  return writeStock(async (transaction) => {
    const products = transaction.objectStore("products");
    const product = { ...(await products.get(id) ?? emptyProduct(id)), cost };
    await products.put(product);
    return publicProduct(product);
  });
}

export async function adjustStock(item: string, delta: number): Promise<Product> {
  const id = productId(item);
  if (!id) throw new Error("Enter a product name.");
  if (!Number.isFinite(delta) || delta === 0) throw new Error("Enter a valid stock change.");
  return writeStock(async (transaction) => {
    const products = transaction.objectStore("products");
    const product = withStockDelta(await products.get(id) ?? emptyProduct(id), delta);
    await products.put(product);
    return publicProduct(product);
  });
}

export async function setProductStock(item: string, stock: number): Promise<Product> {
  const id = productId(item);
  if (!id) throw new Error("Enter a product name.");
  if (!Number.isFinite(stock) || stock < 0 || stock > Number.MAX_SAFE_INTEGER) {
    throw new Error("Enter a valid stock count.");
  }
  return writeStock(async (transaction) => {
    const products = transaction.objectStore("products");
    const countedAtRevision = await nextInventoryRevision(transaction);
    const product = { ...(await products.get(id) ?? emptyProduct(id)), stock, stockKnown: true, countedAtRevision };
    await products.put(product);
    return publicProduct(product);
  });
}

export async function addEntry(input: NewEntry, options: AddEntryOptions = {}): Promise<Entry> {
  const now = Date.now();
  const createdAt = Math.min(options.createdAt ?? now, now);
  const entry: Entry = { ...input, id: crypto.randomUUID(), createdAt };
  return writeStock(async (transaction) => {
    if (entry.source !== "sample") {
      const revision = await nextInventoryRevision(transaction);
      const movement = await replaceMovement(transaction, revision, undefined, stockCandidate(entry));
      await transaction.objectStore("stockMovements").add({ revision, movement }, entry.id);
    }
    await transaction.objectStore("entries").add(entry);
    return entry;
  });
}

export async function updateEntry(id: string, patch: Partial<NewEntry>): Promise<Entry> {
  return writeStock(async (transaction) => {
    const entries = transaction.objectStore("entries");
    const current = await entries.get(id);
    if (!current) throw new Error(`Entry ${id} not found`);
    const updated = { ...current, ...patch, id: current.id, createdAt: current.createdAt };
    const previousCandidate = stockCandidate(current);
    const nextCandidate = stockCandidate(updated);
    const sameMovement = previousCandidate?.item === nextCandidate?.item && previousCandidate?.delta === nextCandidate?.delta;
    if (!sameMovement) {
      const movements = transaction.objectStore("stockMovements");
      const stock = await movements.get(id);
      if (stock) {
        const movement = await replaceMovement(transaction, stock.revision, stock.movement, nextCandidate);
        await movements.put({ revision: stock.revision, movement }, id);
      }
    }
    await entries.put(updated);
    return updated;
  });
}

export async function deleteEntry(id: string): Promise<void> {
  return writeStock(async (transaction) => {
    const movements = transaction.objectStore("stockMovements");
    const stock = await movements.get(id);
    if (stock?.movement) {
      await replaceMovement(transaction, stock.revision, stock.movement, undefined);
    }
    await movements.delete(id);
    await transaction.objectStore("entries").delete(id);
  });
}

/** Entries with from <= createdAt < to (epoch ms), newest first. No args = all. */
export async function listEntries(from = 0, to = Number.MAX_SAFE_INTEGER): Promise<Entry[]> {
  if (!(from < to)) return [];
  const db = await database();
  const entries = await db.getAllFromIndex("entries", "createdAt", IDBKeyRange.bound(from, to, false, true));
  return entries.reverse();
}

/** "Clear my data" for shared phones: deletes ledger and catalog data on this device. */
export async function clearAll(): Promise<void> {
  return writeStock(async (transaction) => {
    await Promise.all(stockStores.map((store) => transaction.objectStore(store).clear()));
  });
}

/** Calls cb after every change. Returns an unsubscribe function. */
export function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
