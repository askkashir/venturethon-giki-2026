const urdu = [
  "صفر ایک دو تین چار پانچ چھ سات آٹھ نو",
  "دس گیارہ بارہ تیرہ چودہ پندرہ سولہ سترہ اٹھارہ انیس",
  "بیس اکیس بائیس تئیس چوبیس پچیس چھبیس ستائیس اٹھائیس انتیس",
  "تیس اکتیس بتیس تینتیس چونتیس پینتیس چھتیس سینتیس اڑتیس انتالیس",
  "چالیس اکتالیس بیالیس تینتالیس چوالیس پینتالیس چھیالیس سینتالیس اڑتالیس انچاس",
  "پچاس اکیاون باون ترپن چون پچپن چھپن ستاون اٹھاون انسٹھ",
  "ساٹھ اکسٹھ باسٹھ تریسٹھ چونسٹھ پینسٹھ چھیاسٹھ سڑسٹھ اڑسٹھ انہتر",
  "ستر اکہتر بہتر تہتر چوہتر پچہتر چھہتر ستتر اٹھہتر اناسی",
  "اسی اکیاسی بیاسی تراسی چوراسی پچاسی چھیاسی ستاسی اٹھاسی نواسی",
  "نوے اکانوے بانوے ترانوے چورانوے پچانوے چھیانوے ستانوے اٹھانوے ننانوے",
];
const roman = [
  "sifar|zero ek|aik do teen|tin chaar|char paanch|panch|paanchh chhe|che|chhay|chhah saat|sat aath|ath nau|no",
  "das gyarah|gyaarah|yarah baarah|barah terah|tera chaudah|choda pandrah|pandra solah|sola satrah|satra atharah|athara unnees|unees",
  "bees|bis ikkis|ikees baaees|baees|bais taees|tais chaubees|chobees pachis|pachees chhabees|chabees sattaees|satais atthaees|athais untees|untis",
  "tees|tis iktees|iktis battees|batis taintees|tentees chauntees|chontees paintees|paintees chhattees|chatees saintees|sentees artees|artis untalees|untalis",
  "chaalees|chalees|chalis iktalees|iktalis bayalees|biyalees|bayalis taintalees|tentalis chawalees|chavalees paintaalees|paintalees|paintalis chhiyalees|chiyalees saintalees|sentalis artalees|artalis unchaas|unchas",
  "pachaas|pachas ikyawan|ikyavan bawan tirpan|terpan chauwan|chowan pachpan chhappan|chappan sattawan|satavan atthawan|athawan unsath|unsatth",
  "saath|satth iksath|iksatth baasath|basath tirsath|tresath chaunsath|chonsath painsath|pensath chhiyasath|chiyasath sarsath arsath unhattar|unhatar",
  "sattar|satar ikhattar|ikahattar bahattar tihattar|tehattar chauhattar|chohattar pachhattar|pachattar chhihattar|chihattar sattattar|satattar athhattar|athattar unaasi|unasi",
  "assi ikyasi|ikyassi bayaasi|bayasi tirasi|terasi chauraasi|chorasi pachaasi|pachasi chhiyasi|chiyasi sataasi|satasi atthaasi|athasi nawasi|navasi",
  "nawwe|navve|naway ikyanve|ikanwe baanve|banwe tiranve|teranwe chauranve|choranwe pachanve|pachanwe chhiyanve|chiyanwe satanve|satanwe athanve|athanwe ninyaanve|ninyanve|ninanwe",
];

export function normalizeWord(input: string): string {
  return input.normalize("NFKC").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u200C\u200D\u0640]/g, "")
    .replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/ه/g, "ہ")
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15));
}

const values = new Map<string, number>();
for (const language of [urdu, roman]) {
  language.forEach((group, decade) => {
    group.split(" ").forEach((aliases, digit) => {
      for (const alias of aliases.split("|")) values.set(normalizeWord(alias), decade * 10 + digit);
    });
  });
}
for (const [word, value] of [["نَو", 9], ["چھے", 6], ["چوداں", 14], ["پنتالیس", 45], ["پینٹالیس", 45], ["تریپن", 53], ["اٹھاون", 58], ["ننانویں", 99], ["ڈیڑھ", 1.5], ["dedh", 1.5], ["derh", 1.5], ["ڈھائی", 2.5], ["دھائی", 2.5], ["dhai", 2.5], ["dhaai", 2.5]] as const) {
  values.set(normalizeWord(word), value);
}

const scales = new Map([
  ["سو", 100], ["sau", 100], ["so", 100],
  ["ہزار", 1000], ["hazar", 1000], ["hazaar", 1000],
  ["لاکھ", 100000], ["lakh", 100000], ["laakh", 100000], ["lac", 100000],
]);
const offsets = new Map([
  ["ساڑھے", 0.5], ["ساڑھ", 0.5], ["saarhe", 0.5], ["sarhe", 0.5], ["saarhay", 0.5], ["saade", 0.5], ["sadhe", 0.5], ["saadhe", 0.5],
  ["پونے", -0.25], ["paune", -0.25], ["pone", -0.25], ["paunay", -0.25],
  ["سوا", 0.25], ["sava", 0.25], ["sawa", 0.25], ["savaa", 0.25],
]);

export interface NumberSpan {
  start: number;
  end: number;
  value: number;
}

function numberValue(word: string | undefined): number | undefined {
  if (!word) return undefined;
  if (/^-?\d+(?:\.\d+)?$/.test(word)) {
    const number = Number(word);
    return number <= Number.MAX_SAFE_INTEGER ? number : undefined;
  }
  return values.get(word);
}

function readNumber(words: string[], start: number): NumberSpan | null {
  let end = start;
  let total = 0;
  let previousScale = Infinity;
  while (end < words.length) {
    let next = end;
    const offset = offsets.get(words[next]);
    if (offset !== undefined) next++;
    const value = numberValue(words[next]);
    if (value !== undefined) next++;

    const scale = scales.get(words[next]);
    if (offset !== undefined && (value === undefined ? scale === undefined : value < 1 || !Number.isInteger(value))) break;
    if (scale !== undefined) {
      if (scale >= previousScale) break;
      total += ((value ?? 1) + (offset ?? 0)) * scale;
      previousScale = scale;
      end = next + 1;
      continue;
    }
    if (value !== undefined && value + (offset ?? 0) < previousScale) {
      total += value + (offset ?? 0);
      end = next;
    }
    break;
  }
  return end > start && Number.isFinite(total) && total <= Number.MAX_SAFE_INTEGER
    ? { start, end, value: total }
    : null;
}

export function findNumbers(words: string[]): NumberSpan[] {
  const spans: NumberSpan[] = [];
  for (let index = 0; index < words.length;) {
    const span = readNumber(words, index);
    if (span) spans.push(span);
    index = span?.end ?? index + 1;
  }
  return spans;
}
