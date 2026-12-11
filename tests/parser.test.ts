import { describe, expect, it } from "vitest";
import { parseUtterance } from "../src/lib/parser";
import { findNumbers, normalizeWord } from "../src/lib/parser/numbers";

const examples = [
  ["Teen suit beche, paintaalees sau ke", "تین سوٹ بیچے، پینتالیس سو کے", "3 suit beche 4500 ke", { type: "sale", item: "suit", qty: 3, total: 4500 }],
  ["Do dupatte beche, saarhe saat sau ka", "دو دوپٹے بیچے، ساڑھے سات سو کا", "۲ دوپٹے بیچے ۷۵۰ کا", { type: "sale", item: "dupatta", qty: 2, total: 750 }],
  ["Bees meter kapra khareeda, aath hazaar ka", "بیس میٹر کپڑا خریدا، آٹھ ہزار کا", "20 meter kapra khareeda 8000 ka", { type: "purchase", item: "kapra", qty: 20, unit: "meter", total: 8000 }],
  ["Dukaan ka kiraya diya, pandrah hazaar", "دکان کا کرایہ دیا، پندرہ ہزار", "dukaan ka kiraya diya 15,000", { type: "expense", item: "rent", total: 15000 }],
  ["Ahmed ko udhaar diya, dhai hazaar", "احمد کو ادھار دیا، ڈھائی ہزار", "احمد کو ادھار دیا ۲۵۰۰", { type: "credit_given", party: "Ahmed", total: 2500 }],
  ["Ek crochet bag becha, baarah sau ka", "ایک کروشیہ بیگ بیچا، بارہ سو کا", "1 crochet bag becha 1200", { type: "sale", item: "crochet bag", qty: 1, total: 1200 }],
  ["Paanch kilo cheeni khareedi, saarhe teen sau ki", "پانچ کلو چینی خریدی، ساڑھے تین سو کی", "5 kg cheeni khareedi 350", { type: "purchase", item: "sugar", qty: 5, unit: "kg", total: 350 }],
  ["Bijli ka bill diya, do hazaar teen sau", "بجلی کا بل دیا، دو ہزار تین سو", "bijli ka bill 2300", { type: "expense", item: "electricity", total: 2300 }],
  ["Chaar topiyan becheen, dedh sau ki ek", "چار ٹوپیاں بیچیں، ڈیڑھ سو کی ایک", "4 topiyan becheen 150 ki 1", { type: "sale", item: "topi", qty: 4, unitPrice: 150, total: 600 }],
  ["Ahmed ne paise wapas diye, hazaar rupay", "احمد نے پیسے واپس دیے، ہزار روپے", "Ahmed ne paise wapas diye 1000", { type: "credit_received", party: "Ahmed", total: 1000 }],
] as const;

describe("ledger parser", () => {
  for (const [roman, urdu, digits, expected] of examples) {
    it.each([roman, urdu, digits])("parses %s", (input) => {
      const result = parseUtterance(input);
      expect(result.fields).toMatchObject(expected);
      expect(result.missing).toEqual([]);
      expect(result.heardText).toBe(input);
    });
  }

  it.each(["", "unknown words", "suit"])("does not guess fields for %j", (input) => {
    const result = parseUtterance(input);
    expect(result.fields).toMatchObject({ type: null, total: null });
    expect(result.missing).toEqual(["type", "total"]);
  });

  it("does not guess the transaction type from an amount alone", () => {
    expect(parseUtterance("4500")).toMatchObject({ fields: { type: null, total: 4500 }, missing: ["type"] });
  });

  it("does not use a bare quantity as a price", () => {
    expect(parseUtterance("تین سوٹ بیچے")).toMatchObject({ fields: { qty: 3, total: null }, missing: ["total"] });
  });

  it("does not use the unit-price marker as a quantity", () => {
    expect(parseUtterance("ٹوپیاں بیچیں، ڈیڑھ سو کی ایک")).toMatchObject({ fields: { qty: null, unitPrice: 150, total: null }, missing: ["total"] });
  });

  it("does not choose an amount from conflicting amounts", () => {
    expect(parseUtterance("تین سوٹ بیچے، 4000 روپے 4500 روپے").missing).toContain("total");
  });

  it("leaves the type missing on a digit-only trade phrase", () => {
    expect(parseUtterance("3 suit 4500")).toMatchObject({
      fields: { type: null, item: "suit", qty: 3, total: 4500 }, missing: ["type"],
    });
  });

  it("recognizes Shruti's suit and dhai spellings", () => {
    expect(parseUtterance("تین سود بیچے پینتالیس سو کے").fields)
      .toMatchObject({ item: "suit", qty: 3, total: 4500 });
    expect(parseUtterance("تین سود بیچے پینٹالیس سو کے").fields)
      .toMatchObject({ type: "sale", item: "suit", qty: 3, total: 4500 });
    expect(parseUtterance("احمد کو ادھار دیا دھائی ہزار").fields)
      .toMatchObject({ party: "Ahmed", total: 2500 });
  });

  it("keeps unfamiliar items", () => {
    expect(parseUtterance("دو ٹوکریاں بیچیں، سات سو کے").fields).toMatchObject({ item: "ٹوکریاں", qty: 2, total: 700 });
  });
});

describe("Urdu numbers", () => {
  it.each([
    ["ساڑھے تین ہزار", 3500], ["پونے دو سو", 175], ["سوا لاکھ", 125000],
    ["ایک لاکھ پینتالیس ہزار تین سو اٹھاون", 145358], ["ڈھائی ہزار", 2500],
    ["paune do hazaar", 1750], ["sava teen lakh", 325000], ["ننانوے", 99],
    ["ninety", undefined], ["۹۹", 99], ["٢٣", 23],
  ] as const)("parses %s as %s", (input, value) => {
    expect(findNumbers(normalizeWord(input).split(" "))[0]?.value).toBe(value);
  });
});

describe("known speech-model mishearings", () => {
  it("reads 'so be je' as 'suit becha' and keeps the amount", () => {
    for (const heard of ["تین سو بے جے پینتالیس سو کے", "تین سو بے جے پینٹالیس سو کے"]) {
      const result = parseUtterance(heard);
      expect(result.fields).toMatchObject({ type: "sale", item: "suit", qty: 3, total: 4500 });
    }
  });

  it("never invents an amount from a lone fragment", () => {
    const result = parseUtterance("سکے");
    expect(result.fields.total).toBeNull();
    expect(result.missing).toContain("total");
  });
});


it.each([
  "suit 2 beche 3000 nahi", "کیا دو سوٹ تین ہزار کے بیچے", "احمد کو دو ہزار ادھار نہیں دیا",
  "بجلی کا بل دو ہزار نہیں دیا", "what electricity expense was 2000?",
])("direct parser does not turn a question or negation into a complete entry: %s", (text) => {
  const result = parseUtterance(text);
  expect(result.fields.type).toBeNull();
  expect(result.missing).toContain("type");
});
