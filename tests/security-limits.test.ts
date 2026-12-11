/**
 * Security limits. Added after a manual, medium-depth review that used the guidance of the Cloudflare
 * security-audit skill (see docs/SECURITY-AUDIT.md). Each test names the finding it protects.
 */
import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createPosSession } from "../src/lib/pos";
import { MAX_TEXT_LENGTH } from "../src/lib/parser/safety";
import { addEntry, setProductPrice } from "../src/lib/store";
import { MAX_AMOUNT } from "../src/lib/costing";

describe("SA-01 amount ceiling holds on every write path", () => {
  it("the store refuses an entry above 1 crore", async () => {
    await expect(addEntry({
      type: "sale", total: MAX_AMOUNT + 1, item: null, qty: null, unit: null, unitPrice: null,
      party: null, heardText: "x", source: "typed",
    })).rejects.toThrow();
  });
  it("the store refuses a price above 1 crore", async () => {
    await expect(setProductPrice("black box", MAX_AMOUNT + 1)).rejects.toThrow();
  });
  it("a spoken price above 1 crore is refused before confirmation", async () => {
    const reply = await createPosSession().handle("price 99999999999 kar do black box");
    expect(reply.kind).toBe("error");
  });
});

describe("SA-02 oversized text is refused before parsing", () => {
  it("rejects text longer than the cap quickly", async () => {
    const started = performance.now();
    const reply = await createPosSession().handle("teen suit beche ".repeat(2000));
    expect(reply.kind).toBe("error");
    expect(performance.now() - started).toBeLessThan(200);
  });
  it("still accepts a normal sentence", async () => {
    const reply = await createPosSession().handle("teen suit beche paintaalees sau ke");
    expect(reply.kind).not.toBe("error");
    expect("teen suit beche paintaalees sau ke".length).toBeLessThan(MAX_TEXT_LENGTH);
  });
});
