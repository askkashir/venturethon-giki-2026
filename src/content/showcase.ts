// Copy for the showcase page `/` (for judges; English with Urdu as the hero type).
// Every number here comes from docs/spike-offline-speech.md. Do not add claims the app
// does not back up (AGENTS.md rule 6).

export const showcase = {
  name: "Bolta Khata",
  nameUr: "بولتا کھاتہ",
  cta: "Use the system",
  ctaNote: "Opens the app in a new tab. No sign-up.",

  hero: {
    kicker: "An offline voice ledger for small shops in Pakistan",
    title: "Speak. The ledger writes itself.",
    titleUr: "بولو، حساب لکھا جائے گا",
    body: "Hold one button and say what you sold, bought or gave on credit, in Urdu. The phone writes it down and adds it up. No typing, no internet, no account.",
    heardUr: "تین سوٹ بیچے، پینتالیس سو کے",
    heardRoman: "teen suit beche, paintaalees sau ke",
    row: { type: "Sold", item: "Suit", qty: "× 3", total: "Rs 4,500" },
    saved: "Saved",
  },

  problem: {
    kicker: "The problem",
    title: "Money moves all day. Nobody writes it down.",
    body: "Many small shopkeepers keep no records, or note only who owes them. At night the drawer has some cash, and the question stays open.",
    events: [
      { label: "Sold 2 suits", amount: "+3,000", tone: "in" },
      { label: "Bought new stock", amount: "−12,000", tone: "out" },
      { label: "Gave Ahmed credit", amount: "2,500", tone: "credit" },
      { label: "Sold 4 dupattas", amount: "+1,400", tone: "in" },
      { label: "Paid the electricity bill", amount: "−800", tone: "out" },
    ],
    question: "So did the shop make money this week?",
    answer: "Nobody knows.",
  },

  how: {
    kicker: "How it works",
    title: "One sentence becomes one ledger row.",
    body: "A small Urdu speech model runs inside the browser and writes down what was said. Simple rules then pick out the action, the item, the quantity and the amount. The shopkeeper checks it and taps Save.",
    words: [
      { ur: "تین", roman: "teen", field: "qty", value: "3" },
      { ur: "سوٹ", roman: "suit", field: "item", value: "Suit" },
      { ur: "بیچے", roman: "beche", field: "type", value: "Sold" },
      { ur: "پینتالیس سو کے", roman: "paintaalees sau ke", field: "total", value: "Rs 4,500" },
    ],
    fields: [
      { key: "type", label: "What happened" },
      { key: "item", label: "Item" },
      { key: "qty", label: "Quantity" },
      { key: "total", label: "Amount" },
    ],
    steps: [
      { n: "1", title: "Hold and speak", body: "Recorded on the phone, 16 kHz mono." },
      { n: "2", title: "Heard on the device", body: "Shruti Urdu speech model in a Web Worker." },
      { n: "3", title: "Understood by rules", body: "Urdu and Roman Urdu numbers, actions, names." },
      { n: "4", title: "Checked, then saved", body: "Stored in the phone's own database. Never uploaded." },
    ],
  },

  offline: {
    kicker: "Works offline",
    title: "Airplane mode is a normal day, not an error.",
    body: "The speech model and its runtime download once and are kept on the phone. After that, every entry is understood and saved with no signal at all.",
    stats: [
      { value: 47.16, suffix: " MB", decimals: 2, label: "voice download: model + runtime, once" },
      { value: 0.2, suffix: " s", decimals: 1, label: "to understand a short sentence on a laptop" },
      { value: 1.7, suffix: " s", decimals: 1, label: "the same sentence with the CPU slowed 6×, like a budget phone" },
      { value: 10, suffix: " of 12", label: "test shop sentences with the numbers heard right" },
    ],
    note: "Measured in Chrome on 12 Dec 2026. Not yet measured on a real 2–3 GB phone; memory use there is unproven.",
    zero: "Rs 0",
    zeroLabel: "per entry. No server, no account, no cloud AI.",
  },

  who: {
    kicker: "Who it's for",
    title: "People who run a business from memory.",
    people: [
      {
        title: "Cloth shop",
        body: "Sells suits and dupattas all day, buys stock every week, gives regulars credit.",
        sayUr: "تین سوٹ بیچے، پینتالیس سو کے",
        say: "Sold 3 suits for 4,500",
      },
      {
        title: "Market stall",
        body: "Vegetables or fruit, dozens of small sales, cash only, hands always busy.",
        sayUr: "دو کلو ٹماٹر بیچے، تین سو کے",
        say: "Sold 2 kilo tomatoes for 300",
      },
      {
        title: "Home seller",
        body: "Crochet or stitched clothes sold on WhatsApp, recorded at the end of the day.",
        sayUr: "احمد کو ڈھائی ہزار ادھار دیے",
        say: "Gave Ahmed 2,500 on credit",
      },
    ],
  },

  change: {
    kicker: "What changes",
    title: "From a guess to a number.",
    before: {
      title: "Today",
      items: ["Writing by hand, or not at all", "Only credit gets noted", "Profit is a feeling", "Records can be lost or read by others"],
    },
    after: {
      title: "With Bolta Khata",
      items: ["One spoken sentence per entry", "Sales, stock, costs and credit", "Money in, out and left by day and week, and profit once stock cost is recorded", "Kept only on the phone, with a clear-my-data button"],
    },
  },

  end: {
    title: "Try it. Say a sale.",
    titleUr: "آزمائیں، ایک بکری بولیں",
    body: "Don't speak Urdu? Tap Try a sample in the app.",
  },

  credits: "Built in six hours at Venturethon, GIKI, 12 Dec 2026. Speech: Shruti Urdu model (Apache-2.0), run with ONNX Runtime Web.",
};
