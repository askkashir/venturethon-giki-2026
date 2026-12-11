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


  // Navigation
  tabToday: { ur: "آج", en: "Today" },
  tabEntries: { ur: "کھاتہ", en: "Entries" },
  tabReport: { ur: "حساب", en: "Report" },
  tabProducts: { ur: "مال", en: "Products" },

  // Speaking
  holdHint: { ur: "بولتے وقت بٹن دبائے رکھیں", en: "Keep holding while you speak" },
  releaseToStop: { ur: "بات ختم ہو تو چھوڑ دیں", en: "Let go when you finish" },
  voiceReadySoon: { ur: "تیار ہو گیا، اب دبا کر بولیں", en: "Voice is ready. Hold and speak now" },
  somethingWrong: { ur: "کچھ گڑبڑ ہوئی۔ لکھ کر بتائیں۔", en: "Something went wrong. Type it instead." },

  // Entry sheet
  whatHappened: { ur: "کیا ہوا؟", en: "What happened?" },
  typeHere: { ur: "کیا ہوا، لکھیں", en: "Type what happened" },
  typeExample: { ur: "مثلاً: teen suit beche 4500", en: "For example: teen suit beche 4500" },
  amount: { ur: "رقم (روپے)", en: "Amount (Rs)" },
  item: { ur: "چیز", en: "Item" },
  qty: { ur: "تعداد", en: "Quantity" },
  person: { ur: "کس کا", en: "Person" },
  missingPerson: { ur: "کس کو؟", en: "Who?" },
  editEntry: { ur: "حساب بدلیں", en: "Edit entry" },
  deleteEntry: { ur: "مٹائیں", en: "Delete" },
  deleted: { ur: "مٹا دیا", en: "Deleted" },
  close: { ur: "بند کریں", en: "Close" },
  saveChanges: { ur: "بدل دیں", en: "Save changes" },

  // Samples
  chooseSample: { ur: "نمونے کا جملہ چنیں", en: "Pick a demo sentence" },
  sampleNote: {
    ur: "یہ نمونے ہیں۔ ان سے بنا حساب «نمونہ» لکھا جائے گا۔",
    en: "These are demo sentences. Entries from them are marked Demo.",
  },
  demoWeek: { ur: "پورے ہفتے کا نمونہ بھریں", en: "Fill a demo week" },
  demoWeekNote: {
    ur: "پچھلے 7 دنوں کا نمونہ حساب، تاکہ رپورٹ دیکھ سکیں",
    en: "Adds 7 days of demo entries so you can see the report",
  },
  demoWeekAdded: { ur: "نمونے کا ہفتہ بھر دیا", en: "Demo week added" },

  // Entries screen
  all: { ur: "سب", en: "All" },
  creditFilter: { ur: "ادھار", en: "Credit" },
  noEntries: { ur: "ابھی کوئی حساب نہیں", en: "No entries yet" },
  creditGivenToday: { ur: "آج ادھار دیا", en: "Credit given today" },

  // Report screen
  last7Days: { ur: "پچھلے سات دن", en: "Last 7 days" },
  profitUnknown: {
    ur: "خریداری لکھیں تو منافع نظر آئے گا",
    en: "Record what you paid for items to see profit",
  },
  noSales: { ur: "اس ہفتے ابھی کچھ نہیں بکا", en: "No sales this week yet" },
  noCredit: { ur: "کسی پر ادھار نہیں", en: "Nobody owes you" },
  paidBack: { ur: "واپس ملا", en: "Paid back" },
  sold: { ur: "بکے", en: "sold" },
  voiceModel: { ur: "آواز کا ماڈل", en: "Voice model" },
  offlineSaved: { ur: "انٹرنیٹ کے بغیر تیار", en: "Ready offline" },
  offlineNotYet: { ur: "ابھی نہیں", en: "Not yet" },
  yes: { ur: "ہاں", en: "Yes" },
  no: { ur: "نہیں", en: "No" },
  allCleared: { ur: "سارا حساب مٹ گیا", en: "All entries deleted" },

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
  paidYouBack: { ur: "نے واپس کیا", en: "paid back" },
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
  amountTooBig: { ur: "رقم پورے روپے میں لکھیں، صفر سے زیادہ اور ایک کروڑ تک۔", en: "Use whole rupees, above zero and up to 1 crore." },
  missingItem: { ur: "کیا چیز؟", en: "What item?" },

  // Shop commands (price, stock, questions)
  posYes: { ur: "ہاں، کر دیں", en: "Yes, do it" },
  posAnswerHint: { ur: "بول کر جواب دیں، یا لکھ کر بھیجیں", en: "Answer by speaking, or type it and send" },
  sendCommand: { ur: "سوال یا حکم بھیجیں", en: "Send as a question or command" },
  commandHint: { ur: "مثلاً: سوٹ کی قیمت پندرہ سو کر دو", en: "e.g. suit ki qeemat pandrah sau kar do" },
  noProducts: { ur: "ابھی کوئی مال درج نہیں", en: "No products yet" },
  addProduct: { ur: "نیا مال", en: "Add product" },
  editProduct: { ur: "مال بدلیں", en: "Edit product" },
  productName: { ur: "نام (انگریزی میں)", en: "Name (in English)" },
  sellPrice: { ur: "بیچنے کی قیمت", en: "Selling price" },
  costPrice: { ur: "خرید کی قیمت", en: "Cost price" },
  stockNow: { ur: "اسٹاک", en: "Stock" },
  restock: { ur: "مزید مال آیا", en: "Restock (add)" },
  costShort: { ur: "خرید", en: "cost" },
  nameEnglishOnly: { ur: "نام انگریزی حروف میں لکھیں۔", en: "Write the name in English letters." },
  addDemoProducts: { ur: "نمونے کا مال شامل کریں", en: "Add demo products" },
  demoProductsAdded: { ur: "نمونے کا مال شامل ہو گیا", en: "Demo products added" },
  inStock: { ur: "اسٹاک", en: "In stock" },
  afterSale: { ur: "بعد میں", en: "After this" },
  notEnoughStock: { ur: "اسٹاک کم ہے", en: "Not enough stock" },
  each: { ur: "فی عدد", en: "each" },
  productHint: { ur: "مثلاً کہیں: گاہک نے black carpet ایک ہزار میں لی", en: "Say: customer bought black carpet for 1000" },
  saveFailed: { ur: "محفوظ نہیں ہو سکا۔", en: "Could not save." },
  pricingSettings: { en: "Pricing settings", ur: "قیمت کی ترتیب" },
  defaultMarkup: { en: "Default profit on cost (%)", ur: "خرید پر طے شدہ منافع (%)" },
  markupHint: { en: "Save updates every product with a known cost: cost + this percentage, rounded to whole rupees. At cost Rs 650, 30% sets Rs 845. Products without a cost stay unchanged.", ur: "محفوظ کرنے سے معلوم خرید والے تمام مال کی قیمت خرید اور اس فیصد کے مطابق پورے روپے میں بدل جائے گی۔ 650 کی خرید پر 30% سے قیمت 845 ہو گی۔ نامعلوم خرید والے مال کی قیمت نہیں بدلے گی۔" },
  suggestedPrice: { en: "Suggested selling price", ur: "تجویز کردہ فروخت قیمت" },
  applySuggestedPrice: { en: "Use suggested price", ur: "تجویز کردہ قیمت رکھیں" },
  deliveryUnitCost: { en: "New delivery: cost per unit", ur: "نیا مال: فی عدد خرید قیمت" },
  restockCostHint: { en: "Updates stock and average cost only. To record payment too, use a purchase entry instead of this restock.", ur: "صرف اسٹاک اور اوسط خرید بدلیں گے۔ ادائیگی بھی لکھنی ہو تو اس کے بجائے خریداری درج کریں۔" },
  costCorrectionHint: { en: "Average cost now. Change this only to correct the current valuation.", ur: "موجودہ اوسط خرید۔ صرف درستگی کے لیے بدلیں۔" },
  invalidProduct: { en: "Check price, cost, stock and delivery cost. Amounts up to 1 crore.", ur: "قیمت، خرید، اسٹاک اور نئے مال کی خرید چیک کریں۔ رقم ایک کروڑ تک۔" },
  duplicateProduct: { en: "This product already exists. Edit it from the list.", ur: "یہ مال پہلے سے موجود ہے۔ فہرست سے اسے بدلیں۔" },
  loading: { en: "Loading…", ur: "تیار ہو رہا ہے…" },
  saving: { en: "Saving…", ur: "محفوظ ہو رہا ہے…" },
  currencyRs: { en: "Rs", ur: "روپے" },
  saleCostTotal: { en: "Cost of this sale", ur: "اس فروخت کی لاگت" },
  saleGrossProfit: { en: "Gross profit", ur: "مجموعی منافع" },
  saleLoss: { en: "Loss", ur: "نقصان" },
  markupOnCost: { en: "Profit on cost", ur: "لاگت پر منافع" },
  marginOnSales: { en: "Margin on sale", ur: "فروخت پر منافع" },
  saleBelowCost: { en: "Below cost. This sale makes a loss; you can still save it.", ur: "قیمت لاگت سے کم ہے۔ اس فروخت میں نقصان ہے؛ پھر بھی محفوظ کر سکتے ہیں۔" },
  saleCostUnknown: { en: "Cost was not recorded. Profit is unknown.", ur: "لاگت درج نہیں۔ منافع معلوم نہیں۔" },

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
