// Smoke test that the contract modules load and return the right shapes.
// Codex adds tests/parser.test.ts (the 10 sentences in docs/test-sentences.md) and
// tests/ledger.test.ts.
import { describe, expect, it } from "vitest";
import { parseUtterance } from "../src/lib/parser";
import { summarizeDay } from "../src/lib/ledger";

describe("contracts", () => {
  it("parseUtterance returns a ParseResult", () => {
    const r = parseUtterance("teen suit 4500");
    expect(r.heardText).toBe("teen suit 4500");
    expect(Array.isArray(r.missing)).toBe(true);
  });
  it("summarizeDay works on an empty list", () => {
    expect(summarizeDay([]).entryCount).toBe(0);
  });
});
