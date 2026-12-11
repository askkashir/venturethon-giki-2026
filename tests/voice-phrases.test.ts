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
  await setProductPrice("suit", 1500);
  await setProductStock("suit", 20);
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
    ["بلیک کارپیٹ دو بیچے دو ہزار", "entry", /Sale, 2 black carpet, Rs 2,000/],
    ["دو کالے قالین بیچے دو ہزار", "entry", /Sale, 2 black carpet, Rs 2,000/],
    ["two black carpets sold for 2000", "entry", /Sale, 2 black carpet, Rs 2,000/],
    ["دو کالے ڈبے بیچے سات سو", "entry", /Sale, 2 black box, Rs 700/],
    ["2 kaalay dabbay beche 700", "entry", /Sale, 2 black box, Rs 700/],
    ["دو چار لیٹر ڈبے بیچے نو سو", "entry", /Sale, 2 4 liter box, Rs 900/],
    ["two four litre boxes sold for 900", "entry", /Sale, 2 4 liter box, Rs 900/],
    ["دو سٹیل بوٹل بیچے سولہ سو", "entry", /Sale, 2 steel bottle, Rs 1,600/],
    ["2 steel bottles sold for 1600", "entry", /Sale, 2 steel bottle, Rs 1,600/],
    ["دو لال چٹائیاں بیچے بارہ سو", "entry", /Sale, 2 red mat, Rs 1,200/],
    ["two red mats sold for 1200", "entry", /Sale, 2 red mat, Rs 1,200/],
    ["دو سفید بالٹیاں بیچے چھ سو", "entry", /Sale, 2 white bucket, Rs 600/],
    ["two white buckets sold for 600", "entry", /Sale, 2 white bucket, Rs 600/],
    ["سفید بالٹی کی قیمت ڈیڑھ سو کر دو", "confirmation", /white bucket.*Rs 150/],
    ["بلیک کارپٹ کی قیمت ساڑھے تین ہزار کر دو", "confirmation", /black carpet.*Rs 3,500/],
    ["red mat 5 beche total 600", "entry", /Sale, 5 red mat, Rs 600/],
    ["پانچ ریڈ میٹ بیچے کل چھ سو", "entry", /Sale, 5 red mat, Rs 600/],
    ["red mat 5 beche 700 per piece", "entry", /Sale, 5 red mat, Rs 3,500/],
    ["red mat das aur aa gaye", "confirmation", /Add 10 units of red mat/],
    ["red mat ka naya maal aaya 10", "confirmation", /Add 10 units of red mat/],
    ["ریڈ میٹ کا نیا مال آیا دس", "confirmation", /Add 10 units of red mat/],
    ["4 liter box das aur aaye", "confirmation", /Add 10 units of 4 liter box/],
    ["بجلی کا خرچہ دو ہزار روپے", "entry", /Expense, electricity, Rs 2,000/],
    ["bijlee ka kharch 2000", "entry", /Expense, electricity, Rs 2,000/],
    ["electricity expense 2000 rupees", "entry", /Expense, electricity, Rs 2,000/],
    ["بجلی کا بل دو ہزار ادا کیا", "entry", /Expense, electricity, Rs 2,000/],
    ["احمد کو دو ہزار ادھار", "entry", /Credit given, Ahmed, Rs 2,000/],
    ["Ahmed ko credit diya 2000", "entry", /Credit given, Ahmed, Rs 2,000/],
    ["gave Ahmed credit 2000", "entry", /Credit given, Ahmed, Rs 2,000/],
    ["Ahmed se 500 udhaar wapas mile", "entry", /Credit received, Ahmed, Rs 500/],
    ["mera expense kya hai", "answer", /expenses: Rs 0/],
    ["میرے اخراجات کتنے ہیں", "answer", /expenses: Rs 0/],
    ["bijli ka bill kitna hai", "answer", /expenses: Rs 0/],
    ["بجلی کا بل کتنا ہے", "answer", /expenses: Rs 0/],
    ["تین سوٹس بیچے پینتالیس سو", "entry", /Sale, 3 suit, Rs 4,500/],
    ["three suits sold for 4500", "entry", /Sale, 3 suit, Rs 4,500/],
    ["suit ki qeemat dedh sau kar do", "confirmation", /suit.*Rs 150/],
    ["suit ki qeemat saarhe teen hazaar kar do", "confirmation", /suit.*Rs 3,500/],
    ["credit given to Ahmed 2000", "entry", /Credit given, Ahmed, Rs 2,000/],
    ["received credit from Ahmed 500", "entry", /Credit received, Ahmed, Rs 500/],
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


describe("queries and unclear voice never save", () => {
  it.each([
    "did I sell 2 black box for 700?", "kya 2 red mat beche 1200", "red mat ki price 700 mat karo",
    "احمد کو دو ہزار ادھار نہیں دیا", "بجلی کا بل دو ہزار نہیں دیا", "red mat 2", "بجلی",
  ])("keeps %s read-only or incomplete", async (text) => {
    const pos = createPosSession();
    const reply = await pos.handle(text);
    expect(reply.kind !== "entry" || !reply.canConfirmByVoice).toBe(true);
    expect((await pos.handle("haan")).kind).not.toBe("saved");
  });
});
