import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from "idb";
import { canonicalParty, expenseCategory, normalizeLedgerItem } from "./parser";
import { MAX_AMOUNT, priceFromMarkup, type SaleCostSnapshot } from "./costing";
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
  /** Acquisition or sale-time unit cost, used to value an edit or reversal. */
  unitCost?: number | null;
}

interface EntryStock {
  revision: number;
  movement?: StockMovement;
}

type StoredProduct = Product & { countedAtRevision?: number };

interface LedgerDatabase extends DBSchema {
  entries: {
    key: string;
    value: Entry & SaleCostSnapshot;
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
const changeChannelName = "bolta-khata-changes";
let changeChannel: BroadcastChannel | undefined;
let stopSync: (() => void) | undefined;

function createChangeChannel(): BroadcastChannel | undefined {
  if (typeof window === "undefined" || typeof window.BroadcastChannel !== "function") return undefined;
  try { return new window.BroadcastChannel(changeChannelName); } catch { return undefined; }
}

function startSync(): void {
  if (stopSync || typeof window === "undefined") return;
  changeChannel = createChangeChannel();
  if (changeChannel) changeChannel.onmessage = (event) => {
    if (event.data === "changed") emit();
  };
  // Catch up after a suspended tab wakes, including browsers without BroadcastChannel.
  const refresh = () => emit();
  const visible = () => { if (typeof document !== "undefined" && document.visibilityState === "visible") emit(); };
  window.addEventListener("focus", refresh);
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", visible);
  stopSync = () => {
    changeChannel?.close();
    changeChannel = undefined;
    window.removeEventListener("focus", refresh);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", visible);
    stopSync = undefined;
  };
}

function broadcastChange(): void {
  // Writes can originate from a module without subscribers, so send through a temporary channel then close it.
  const channel = changeChannel ?? createChangeChannel();
  try { channel?.postMessage("changed"); } catch { /* Focus/visibility still catches up if messaging is unavailable. */ }
  if (channel && channel !== changeChannel) channel.close();
}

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
    broadcastChange();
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

function withValuedDelta(product: StoredProduct, delta: number, unitCost: number | null | undefined): StoredProduct {
  const next = withStockDelta(product, delta);
  if (Math.abs(next.stock) < 1e-9 || delta === 0) return next;
  // Unknown opening stock or unknown acquisition cost must not invent a weighted cost.
  if (unitCost === null || (product.stock > 0 && product.cost == null)) return { ...next, cost: null };
  if (unitCost === undefined) return next; // Legacy unvalued stock movement.
  const value = (product.stock > 0 ? product.stock * (product.cost ?? 0) : 0) + delta * unitCost;
  if (value < -1e-6) throw new Error("This correction would make inventory value negative. Check purchase costs first.");
  return { ...next, cost: Math.max(0, value) / next.stock };
}

function stockCandidate(entry: Entry & SaleCostSnapshot): StockMovement | undefined {
  if (entry.source === "sample" || !entry.item || entry.qty === null || entry.qty <= 0 || !Number.isFinite(entry.qty)) {
    return undefined;
  }
  const item = productId(entry.item);
  if (!item) return undefined;
  if (entry.type === "purchase") return { item, delta: entry.qty, unitCost: entry.total / entry.qty };
  if (entry.type === "sale") return { item, delta: -entry.qty, unitCost: entry.costBasis };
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
    // Apply net quantity/value together: editing a sale does not temporarily put all stock back.
    const quantity = next.delta - before.delta;
    const changed = withStockDelta(oldProduct, quantity);
    if (changed.stock > 0 && before.unitCost !== undefined && next.unitCost !== undefined &&
        before.unitCost !== null && next.unitCost !== null && oldProduct.cost != null) {
      const value = oldProduct.stock * oldProduct.cost - before.delta * before.unitCost + next.delta * next.unitCost;
      if (value < -1e-6) throw new Error("This correction would make inventory value negative. Check purchase costs first.");
      changed.cost = Math.max(0, value) / changed.stock;
    } else if (before.unitCost === null || next.unitCost === null) changed.cost = null;
    await products.put(changed);
    return next;
  }
  if (before && oldProduct) await products.put(withValuedDelta(oldProduct, -before.delta, before.unitCost));
  if (next) await products.put(withValuedDelta(newProduct ?? emptyProduct(next.item), next.delta, next.unitCost));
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
  if (!Number.isSafeInteger(price) || price < 0 || price > MAX_AMOUNT) throw new Error("Enter a valid price in whole rupees.");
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
  if (!Number.isFinite(cost) || cost < 0 || cost > MAX_AMOUNT) throw new Error("Enter a valid cost, at most 1 crore rupees.");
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

/** Store boundary validation also protects typed edits and voice confirmation. */
function validateEntry(entry: NewEntry): void {
  if (!Number.isSafeInteger(entry.total) || entry.total <= 0 || entry.total > MAX_AMOUNT) {
    throw new Error("Enter a positive whole-rupee amount, at most 1 crore.");
  }
  if (entry.qty !== null && (!Number.isFinite(entry.qty) || entry.qty <= 0 || entry.qty > Number.MAX_SAFE_INTEGER)) {
    throw new Error("Enter a valid quantity.");
  }
  if (entry.unitPrice !== null && (!Number.isFinite(entry.unitPrice) || entry.unitPrice < 0 || entry.unitPrice > MAX_AMOUNT)) {
    throw new Error("Enter a valid unit price, at most 1 crore.");
  }
}

async function snapshotSaleCost(transaction: StockTransaction, entry: Entry & SaleCostSnapshot): Promise<void> {
  if (entry.type !== "sale") return;
  const product = entry.item ? await transaction.objectStore("products").get(productId(entry.item)) : undefined;
  entry.costBasis = product?.cost ?? null;
}

/** Add a priced stock delivery without creating a ledger expense. To record payment, use a purchase entry. */
export async function restockProduct(item: string, qty: number, unitCost: number): Promise<Product> {
  const id = productId(item);
  if (!id) throw new Error("Enter a product name.");
  if (!Number.isFinite(qty) || qty <= 0 || qty > Number.MAX_SAFE_INTEGER) throw new Error("Enter a valid restock quantity.");
  if (!Number.isFinite(unitCost) || unitCost < 0 || unitCost > MAX_AMOUNT || qty * unitCost > MAX_AMOUNT) {
    throw new Error("Enter a valid stock delivery cost, at most 1 crore.");
  }
  return writeStock(async (transaction) => {
    const products = transaction.objectStore("products");
    const current = await products.get(id) ?? emptyProduct(id);
    const product = withValuedDelta(current, qty, unitCost);
    await products.put(product);
    return publicProduct(product);
  });
}

export async function getDefaultMarkupPercent(): Promise<number> {
  const db = await database();
  return await db.get("inventoryMetadata", "defaultMarkupPercent") ?? 0;
}

export async function setDefaultMarkupPercent(percent: number): Promise<void> {
  if (!Number.isFinite(percent) || percent < 0 || percent > 10_000) throw new Error("Enter a profit percentage between 0 and 10,000.");
  await writeStock(async (transaction) => {
    const products = transaction.objectStore("products");
    for (const product of await products.getAll()) {
      if (product.cost != null) await products.put({ ...product, price: priceFromMarkup(product.cost, percent) });
    }
    await transaction.objectStore("inventoryMetadata").put(percent, "defaultMarkupPercent");
  });
}

export interface ProductPatch {
  createOnly?: boolean;
  price?: number;
  cost?: number;
  stock?: number;
  restock?: { qty: number; unitCost: number };
}

/** Save an edited product and priced delivery together, so retrying cannot duplicate half a save. */
export async function saveProduct(item: string, patch: ProductPatch): Promise<Product> {
  const id = productId(item);
  if (!id) throw new Error("Enter a product name.");
  if (patch.price !== undefined && (!Number.isSafeInteger(patch.price) || patch.price < 0 || patch.price > MAX_AMOUNT)) {
    throw new Error("Enter a valid price in whole rupees, at most 1 crore.");
  }
  if (patch.cost !== undefined && (!Number.isFinite(patch.cost) || patch.cost < 0 || patch.cost > MAX_AMOUNT)) {
    throw new Error("Enter a valid cost, at most 1 crore rupees.");
  }
  if (patch.stock !== undefined && (!Number.isFinite(patch.stock) || patch.stock < 0 || patch.stock > Number.MAX_SAFE_INTEGER)) {
    throw new Error("Enter a valid stock count.");
  }
  const delivery = patch.restock;
  if (delivery && (!Number.isFinite(delivery.qty) || delivery.qty <= 0 || delivery.qty > Number.MAX_SAFE_INTEGER ||
      !Number.isFinite(delivery.unitCost) || delivery.unitCost < 0 || delivery.unitCost > MAX_AMOUNT ||
      delivery.qty * delivery.unitCost > MAX_AMOUNT)) {
    throw new Error("Enter a valid stock delivery, at most 1 crore rupees.");
  }
  return writeStock(async (transaction) => {
    const products = transaction.objectStore("products");
    const current = await products.get(id);
    if (patch.createOnly && current) throw new Error("A product with this name already exists.");
    let product = current ?? emptyProduct(id);
    if (patch.price !== undefined) product = { ...product, price: patch.price };
    if (patch.cost !== undefined) product = { ...product, cost: patch.cost };
    if (patch.stock !== undefined) {
      product = { ...product, stock: patch.stock, stockKnown: true, countedAtRevision: await nextInventoryRevision(transaction) };
    }
    if (delivery) product = withValuedDelta(product, delivery.qty, delivery.unitCost);
    await products.put(product);
    return publicProduct(product);
  });
}

export async function addEntry(input: NewEntry, options: AddEntryOptions = {}): Promise<Entry> {
  const now = Date.now();
  const createdAt = Math.min(options.createdAt ?? now, now);
  if (!Number.isFinite(createdAt)) throw new Error("Enter a valid entry date.");
  validateEntry(input);
  const entry: Entry & SaleCostSnapshot = { ...input, id: crypto.randomUUID(), createdAt };
  if (entry.party && (entry.type === "credit_given" || entry.type === "credit_received")) entry.party = canonicalParty(entry.party);
  return writeStock(async (transaction) => {
    if (entry.source !== "sample") {
      await snapshotSaleCost(transaction, entry);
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
    const updated: Entry & SaleCostSnapshot = { ...current, ...patch, id: current.id, createdAt: current.createdAt };
    if (updated.party && (updated.type === "credit_given" || updated.type === "credit_received")) updated.party = canonicalParty(updated.party);
    validateEntry(updated);
    // Price/quantity corrections keep the original cost. Moving a sale to a new product takes that product's cost.
    if (updated.type === "sale" && updated.source !== "sample" &&
        (current.type !== "sale" || productId(current.item ?? "") !== productId(updated.item ?? ""))) {
      await snapshotSaleCost(transaction, updated);
    }
    const previousCandidate = stockCandidate(current);
    const nextCandidate = stockCandidate(updated);
    const sameMovement = previousCandidate?.item === nextCandidate?.item && previousCandidate?.delta === nextCandidate?.delta && previousCandidate?.unitCost === nextCandidate?.unitCost;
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
  return entries.reverse().map((entry) => {
    if (entry.party && (entry.type === "credit_given" || entry.type === "credit_received")) {
      return { ...entry, party: canonicalParty(entry.party) };
    }
    if (entry.type === "expense") {
      const category = expenseCategory(entry.item ?? "") ?? (!entry.item ? expenseCategory(entry.heardText) : null);
      if (category) return { ...entry, item: category };
    }
    return entry;
  });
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
  startSync();
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) stopSync?.();
  };
}
