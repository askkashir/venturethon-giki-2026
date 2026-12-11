// Every UI string in Urdu and English. Components never hard-code text.
// Owned by Claude. Keys are stable; wording can change.

export type Lang = "ur" | "en";

export const strings = {
  appName: { ur: "بولتا کھاتہ", en: "Bolta Khata" },
  tagline: { ur: "بولو، حساب لکھ جائے گا", en: "Speak, and the ledger writes itself" },

  // Header
  otherLang: { ur: "English", en: "اردو" },
  switchLang: { ur: "انگریزی میں دیکھیں", en: "Switch to Urdu" },
  noInternet: { ur: "انٹرنیٹ نہیں، ایپ چل رہی ہے", en: "No internet, still works" },

  // Today screen
  today: { ur: "آج", en: "Today" },
  moneyIn: { ur: "آیا", en: "In" },
  moneyOut: { ur: "گیا", en: "Out" },
  left: { ur: "بچا", en: "Left" },
  holdToSpeak: { ur: "دبا کر بولیں", en: "Hold and speak" },
  listening: { ur: "سن رہا ہوں…", en: "Listening…" },
  thinking: { ur: "لکھ رہا ہوں…", en: "Writing it down…" },
  typeInstead: { ur: "لکھ کر بتائیں", en: "Type instead" },
  trySample: { ur: "نمونہ آزمائیں", en: "Try a sample" },
  demoLabel: { ur: "نمونہ", en: "Demo" },
  saidLabel: { ur: "کہا", en: "said" },
  owesYou: { ur: "پر ادھار", en: "owes you" },
  paidBack: { ur: "نے واپس کیا", en: "paid back" },
  noEntriesYet: { ur: "آج ابھی کوئی حساب نہیں", en: "Nothing recorded today yet" },
  firstHint: {
    ur: "بٹن دبا کر بولیں: «تین سوٹ بیچے، پینتالیس سو کے»",
    en: "Hold the button and say what you sold, bought or spent",
  },

  // Confirm card
  checkThis: { ur: "ٹھیک لکھا؟", en: "Is this right?" },
  confirm: { ur: "ٹھیک ہے", en: "Save" },
  retry: { ur: "دوبارہ", en: "Again" },
  heard: { ur: "سنا:", en: "Heard:" },
  tapToFix: { ur: "غلط ہو تو چھو کر ٹھیک کریں", en: "Tap any part to fix it" },
  missingAmount: { ur: "کتنے روپے؟", en: "How many rupees?" },
  missingItem: { ur: "کیا چیز؟", en: "What item?" },

  // Entry types
  sale: { ur: "بیچا", en: "Sold" },
  purchase: { ur: "خریدا", en: "Bought" },
  expense: { ur: "خرچہ", en: "Expense" },
  credit_given: { ur: "ادھار دیا", en: "Gave credit" },
  credit_received: { ur: "ادھار واپس", en: "Credit paid back" },

  // Hisaab (report) screen
  hisaab: { ur: "حساب", en: "Report" },
  thisWeek: { ur: "اس ہفتے", en: "This week" },
  profit: { ur: "منافع", en: "Profit" },
  topItems: { ur: "سب سے زیادہ بکا", en: "Best sellers" },
  whoOwes: { ur: "کس پر ادھار ہے", en: "Who owes you" },
  clearMyData: { ur: "میرا سارا حساب مٹائیں", en: "Clear my data" },
  clearConfirm: {
    ur: "اس فون سے سارا حساب مٹ جائے گا۔ پکا؟",
    en: "This deletes every entry on this phone. Sure?",
  },
  cancel: { ur: "رہنے دیں", en: "Cancel" },

  // States and errors
  offlineOk: { ur: "انٹرنیٹ کے بغیر چل رہا ہے", en: "Working without internet" },
  modelLoading: { ur: "آواز سمجھنے والا حصہ تیار ہو رہا ہے", en: "Getting voice ready" },
  micDenied: {
    ur: "مائیک کی اجازت نہیں ملی۔ لکھ کر بتائیں۔",
    en: "No microphone permission. Type it instead.",
  },
  didNotCatch: { ur: "سمجھ نہیں آیا، دوبارہ بولیں", en: "Didn't catch that, try again" },
  saved: { ur: "لکھ لیا", en: "Saved" },
  undo: { ur: "واپس", en: "Undo" },

  // Device meter
  deviceMeter: { ur: "فون پر بوجھ", en: "On this device" },
  modelSize: { ur: "ماڈل کا سائز", en: "Model size" },
  memory: { ur: "میموری", en: "Memory" },
  speed: { ur: "رفتار", en: "Speed" },
  notMeasured: { ur: "ابھی نہیں ناپا", en: "Not measured yet" },

  // Showcase
  useTheSystem: { ur: "ایپ کھولیں", en: "Use the system" },
} satisfies Record<string, Record<Lang, string>>;

export type StringKey = keyof typeof strings;

export function t(key: StringKey, lang: Lang): string {
  return strings[key][lang];
}

/** Rupees with thousands separators; Urdu uses the same digits shopkeepers see on receipts. */
export function rupees(amount: number, lang: Lang): string {
  const n = Math.round(amount).toLocaleString("en-PK");
  return lang === "ur" ? `${n} روپے` : `Rs ${n}`;
}
