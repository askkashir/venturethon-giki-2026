import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { createPosSession } from "../src/lib/pos";
import { clearAll, setProductCost, setProductPrice, setProductStock } from "../src/lib/store";
import { DEMO_PRODUCTS } from "../src/lib/catalog-match";

beforeEach(async () => {
  await clearAll();
  for (const d of DEMO_PRODUCTS) {
    await setProductPrice(d.item, d.price);
    await setProductStock(d.item, d.stock);
    await setProductCost(d.item, d.cost);
  }
});

const say = async (text: string) => createPosSession().handle(text, "voice");

describe("phrases a shopkeeper really says", () => {
  const cases: [string, string, RegExp][] = [
    ["پانچ ریڈ میٹ بیچے چھ سو", "entry", /Sale, 5 red mat, Rs 3,000/],
    ["دس بلیک باکس خریدے تین ہزار کے", "entry", /Purchase, 10 black box, Rs 3,000/],
    ["ریڈ میٹ کی قیمت سات سو کر دو", "confirmation", /red mat's price from Rs 600 to Rs 700/],
    ["ریڈ میٹ کا اسٹاک پچاس کر دو", "confirmation", /red mat stock to 50/],
    ["ریڈ میٹ دس اور آ گئے", "confirmation", /Add 10 units of red mat/],
    ["red mat ka stock 40 kar do", "confirmation", /red mat stock to 40/],
    ["red mat ki price 650 kar do", "confirmation", /to Rs 650/],
    ["red mat 5 beche 800", "entry", /Sale, 5 red mat, Rs 800/],
    ["kala carpet 2 beche", "entry", /Sale, 2 black carpet/],
    ["آج کی بکری کتنی ہوئی", "answer", /sales/],
    ["بلیک باکس کتنے بچے ہیں", "answer", /Stock for black box: 40/],
    ["احمد کو ڈھائی ہزار ادھار دیے", "entry", /Credit given, Ahmed, Rs 2,500/],
    ["کس کا ادھار باقی ہے", "answer", /outstanding credit/],
    ["بجلی کا بل دو ہزار", "entry", /Expense, electricity, Rs 2,000/],
  ];
  for (const [text, kind, message] of cases) {
    it(text, async () => {
      const r = await say(text);
      expect(r.kind).toBe(kind);
      expect(("message" in r ? r.message.en : "")).toMatch(message);
    });
  }

  it("never saves a junk sale from a ranking question", async () => {
    for (const text of ["سب سے زیادہ کیا بکا", "کیا چیز کم ہے"]) {
      expect((await say(text)).kind).toBe("answer");
    }
  });

  it("answers an Urdu-script name for credit saved as Ahmed", async () => {
    const pos = createPosSession();
    await pos.handle("احمد کو ڈھائی ہزار ادھار دیے", "voice");
    expect((await pos.handle("haan", "voice")).kind).toBe("saved");
    const r = await say("احمد کا کتنا ادھار ہے");
    expect("message" in r && r.message.en).toMatch(/Ahmed's credit balance is Rs 2,500/);
  });
});
