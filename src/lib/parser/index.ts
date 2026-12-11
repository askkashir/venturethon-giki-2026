// STUB (Claude). Codex replaces the insides; keep the signature.
// Real version: Urdu script first (the speech model outputs Urdu script, numbers as words,
// e.g. "پینتالیس سو"), Roman Urdu second ("paintaalees sau"). Split into numbers.ts and
// lexicon.ts as you like. Never guess a required field: put it in `missing`.
import type { ParseResult } from "../types";

export function parseUtterance(text: string): ParseResult {
  const started = performance.now();
  const digits = text.match(/\d+/g)?.map(Number) ?? [];
  const total = digits.length ? Math.max(...digits) : null;
  return {
    fields: {
      type: "sale",
      item: null,
      qty: null,
      unit: null,
      unitPrice: null,
      total,
      party: null,
    },
    missing: total === null ? ["total", "item"] : ["item"],
    confidence: 0.2,
    heardText: text,
    ms: performance.now() - started,
  };
}
