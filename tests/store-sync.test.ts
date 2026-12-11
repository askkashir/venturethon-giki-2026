import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NewEntry } from "../src/lib/types";

class Channel {
  static channels = new Set<Channel>();
  static posts = 0;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  constructor(readonly name: string) { Channel.channels.add(this); }
  postMessage(data: unknown) {
    Channel.posts++;
    for (const other of Channel.channels) {
      if (other !== this && other.name === this.name) queueMicrotask(() => {
        if (Channel.channels.has(other)) other.onmessage?.({ data });
      });
    }
  }
  close() { Channel.channels.delete(this); }
}

let store: typeof import("../src/lib/store");
let otherTab: typeof import("../src/lib/store");
let browser: EventTarget;
let page: EventTarget;
const unsubs: (() => void)[] = [];
const sample: NewEntry = { type: "sale", item: "suit", qty: 1, unit: null, unitPrice: 100, total: 100, party: null, heardText: "", source: "sample" };

beforeEach(async () => {
  browser = new EventTarget();
  Object.assign(browser, { BroadcastChannel: Channel });
  page = new EventTarget();
  Object.assign(page, { visibilityState: "visible" });
  vi.stubGlobal("window", browser);
  vi.stubGlobal("document", page);
  vi.resetModules();
  store = await import("../src/lib/store");
  vi.resetModules();
  otherTab = await import("../src/lib/store");
  await store.clearAll();
  Channel.posts = 0;
});

afterEach(async () => {
  for (const off of unsubs.splice(0)) off();
  vi.restoreAllMocks();
  await store.clearAll();
  expect(Channel.channels.size).toBe(0);
  vi.unstubAllGlobals();
});

describe("live invalidation between independent tabs", () => {
  it("notifies the other module after a committed write, with no echo loop", async () => {
    const readings: Promise<unknown>[] = [];
    unsubs.push(store.subscribe(() => { readings.push(store.getProduct("suit")); }));
    await otherTab.setProductPrice("suit", 1234);
    await Promise.resolve();
    expect(await readings[0]).toMatchObject({ price: 1234 });
    expect(readings).toHaveLength(1);
    expect(Channel.posts).toBe(1);
    await otherTab.setProductStock("suit", 17);
    await Promise.resolve();
    expect(await readings[1]).toMatchObject({ stock: 17 });
    expect(Channel.posts).toBe(2);
  });

  it("does not notify or broadcast a failed transaction", async () => {
    vi.spyOn(crypto, "randomUUID").mockReturnValue("00000000-0000-0000-0000-000000000001");
    await otherTab.addEntry(sample);
    Channel.posts = 0;
    const listener = vi.fn();
    unsubs.push(store.subscribe(listener));
    await expect(otherTab.addEntry(sample)).rejects.toThrow();
    await Promise.resolve();
    expect(listener).not.toHaveBeenCalled();
    expect(Channel.posts).toBe(0);
  });

  it("catches up on focus and visibility without BroadcastChannel", async () => {
    Object.assign(browser, { BroadcastChannel: undefined });
    const listener = vi.fn();
    const off = store.subscribe(listener);
    unsubs.push(off);
    await otherTab.setProductPrice("suit", 500);
    expect(listener).not.toHaveBeenCalled();
    browser.dispatchEvent(new Event("focus"));
    page.dispatchEvent(new Event("visibilitychange"));
    expect(listener).toHaveBeenCalledTimes(2);
    off();
    browser.dispatchEvent(new Event("focus"));
    page.dispatchEvent(new Event("visibilitychange"));
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
