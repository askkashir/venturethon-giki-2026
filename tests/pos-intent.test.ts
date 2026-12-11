import { describe, expect, it } from "vitest";
import { normalizeLedgerItem } from "../src/lib/parser";
import { parsePosAmount, parsePosIntent } from "../src/lib/pos/intent";

describe("offline POS intent", () => {
  it.each([
    "suit ki qeemat pandrah sau kar do",
    "سوٹ کی قیمت پندرہ سو کر دو",
    "set suit price to 1,500 rupees",
    "سوٹ کی قیمت ۱۲۰۰ سے ۱۵۰۰ کر دو",
    "increase suit price to Rs 1500",
  ])("reads an explicit price change from %s", (heardText) => {
    expect(parsePosIntent(heardText)).toMatchObject({
      kind: "set_price", item: "suit", price: 1500, missing: [], heardText,
    });
  });

  it("keeps descriptive words in a product name and normalizes only complete aliases", () => {
    expect(normalizeLedgerItem("  سوٹس  ")).toBe("suit");
    expect(normalizeLedgerItem("Blue Suits")).toBe("blue suits");
    expect(parsePosIntent("put blue shoes price 1200")).toMatchObject({
      kind: "set_price", item: "blue shoes", price: 1200,
    });
  });

  it.each([
    ["qeemat pandrah sau kar do", { item: null, price: 1500, missing: ["item"] }],
    ["suit ki qeemat badlo", { item: "suit", price: null, missing: ["price"] }],
    ["set suit or topi price to 1200", { item: null, price: 1200, missing: ["item"] }],
    ["set suit price to 1200 or 1500", { item: "suit", price: null, missing: ["price"] }],
    ["increase suit price by 10", { item: "suit", price: null, missing: ["price"] }],
  ])("asks for a missing or ambiguous price field in %s", (heardText, fields) => {
    expect(parsePosIntent(heardText)).toMatchObject({ kind: "set_price", ...fields });
  });

  it.each([
    ["das suit aur aaye", "add", 10],
    ["دس سوٹ اور آئے", "add", 10],
    ["add 2 dozen suits to stock", "add", 24],
    ["suit ka stock 2 kam kar do", "add", -2],
    ["stock سوٹ ۲۰ کر دو", "set", 20],
    ["set suit stock to 0", "set", 0],
  ])("reads a stock update from %s", (heardText, mode, delta) => {
    expect(parsePosIntent(heardText)).toMatchObject({
      kind: "adjust_stock", mode, item: "suit", delta, missing: [],
    });
  });

  it("keeps the direction for a stock clarification", () => {
    expect(parsePosIntent("suit ka stock kam kar do")).toMatchObject({
      kind: "adjust_stock", mode: "add", direction: -1, item: "suit", delta: null, missing: ["delta"],
    });
  });

  it.each([
    ["suit ka stock kitna hai", { metric: "stock", period: "all", item: "suit" }],
    ["سوٹ کی قیمت بتائیں", { metric: "price", period: "all", item: "suit" }],
    ["qeemat batao", { metric: "price", missing: ["item"] }],
    ["آج کتنا منافع ہوا", { metric: "profit", period: "today" }],
    ["is haftay kitni sale hui", { metric: "sales", period: "week", item: null }],
    ["Ahmed par kitna udhaar hai", { metric: "credit", party: "ahmed" }],
    ["احمد پر کتنا ادھار ہے", { metric: "credit", party: "احمد" }],
    ["aaj kitna paisa aaya", { metric: "money_in", period: "today" }],
    ["how much money went out this week", { metric: "money_out", period: "week" }],
    ["aaj kitna kharcha hua", { metric: "expenses", period: "today" }],
    ["show purchases this week", { metric: "purchases", period: "week" }],
    ["show customers", { metric: "customers", period: "all" }],
  ])("keeps a report read-only for %s", (heardText, fields) => {
    expect(parsePosIntent(heardText)).toMatchObject({ kind: "query", ...fields });
  });

  it.each(["suit ki qeemat mat badlo", "don't change price of suit", "change suit price to 1200?", "which products do you recommend?"])(
    "leaves unsupported or negative phrasing untouched in %s", (heardText) => {
      expect(parsePosIntent(heardText)).toMatchObject({ kind: "unsupported", missing: ["command"] });
    },
  );

  it.each(["haan", "yes", "جی ہاں"])("recognizes explicit confirmation %s", (heardText) => {
    expect(parsePosIntent(heardText).kind).toBe("confirm");
  });

  it.each(["nahi", "cancel", "جی نہیں"])("recognizes explicit cancellation %s", (heardText) => {
    expect(parsePosIntent(heardText).kind).toBe("cancel");
  });

  it.each([
    ["teen suit beche paintaalees sau ke", "sale", 4500],
    ["بیس میٹر کپڑا خریدا، آٹھ ہزار کا", "purchase", 8000],
    ["ahmed ko udhaar diya 2500", "credit_given", 2500],
    ["kiraya 5000 diya", "expense", 5000],
  ])("continues to use the ledger parser for %s", (heardText, type, total) => {
    expect(parsePosIntent(heardText)).toMatchObject({ kind: "record_entry", entry: { fields: { type, total } } });
  });

  it.each([
    ["پندرہ سو روپے", 1500],
    ["1,500 rs", 1500],
    ["−2", -2],
    ["do", 2],
    ["سوا لاکھ", 125000],
    ["", null],
    ["3 4", null],
    ["aaj pandrah sau", null],
  ])("reads only a standalone amount from %j", (answer, value) => {
    expect(parsePosAmount(answer)).toBe(value);
  });
});
