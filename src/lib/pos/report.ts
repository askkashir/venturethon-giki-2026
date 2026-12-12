import { costMap, creditBalances, summarizePeriod } from "../ledger";
import { canonicalParty, expenseCategory, normalizeLedgerItem } from "../parser";
import { getProduct, listEntries, listProducts } from "../store";
import type { Entry } from "../types";
import type { PosIntent } from "./intent";

export type PosMessage = { en: string; ur: string };
export type PosQuery = Extract<PosIntent, { kind: "query" }>;

const numberFormat = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 });
export const money = (value: number) => numberFormat.format(value);
export const say = (en: string, ur: string): PosMessage => ({ en, ur });

function nameKey(name: string): string {
  return name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

function startOfPeriod(period: PosQuery["period"]): number {
  if (period === "all") return -Infinity;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (period === "week") start.setDate(start.getDate() - 6);
  return start.getTime();
}

function creditAnswer(entries: Entry[], spokenParty: string | null): PosMessage {
  const party = spokenParty && canonicalParty(spokenParty);
  const realCredit = entries.filter(({ type }) => type === "credit_given" || type === "credit_received");
  if (party) {
    const matches = realCredit.filter((entry) => entry.party && nameKey(canonicalParty(entry.party)) === nameKey(party));
    if (matches.length === 0) return say(`No credit record for ${party}.`, `${party} کا ادھار درج نہیں ہے۔`);
    const owed = matches.reduce((sum, entry) => sum + (entry.type === "credit_given" ? entry.total : -entry.total), 0);
    return say(`${party}'s credit balance is Rs ${money(owed)}.`, `${party} کا بقایا ${money(owed)} روپے ہے۔`);
  }

  const parties = realCredit.map((entry) => ({ ...entry, party: entry.party ? nameKey(canonicalParty(entry.party)) : null }));
  const owed = creditBalances(parties).reduce((sum, balance) => sum + Math.max(0, balance.owed), 0);
  return say(`Total outstanding credit is Rs ${money(owed)}.`, `کل بقایا ادھار ${money(owed)} روپے ہے۔`);
}

export async function answerQuery(query: PosQuery): Promise<PosMessage> {
  if (query.metric === "stock" || query.metric === "price") {
    const product = query.item ? await getProduct(query.item) : undefined;
    const item = product?.item ?? query.item ?? "";
    if (query.metric === "stock") {
      if (!product || product.stockKnown === false) return say(`Stock for ${item} is not recorded.`, `${item} کا اسٹاک درج نہیں ہے۔`);
      return say(`Stock for ${item}: ${money(product.stock)}.`, `${item} کا اسٹاک ${money(product.stock)} ہے۔`);
    }
    if (!product || product.price === null) return say(`No selling price is set for ${item}.`, `${item} کی فروخت کی قیمت مقرر نہیں۔`);
    return say(`${item} costs Rs ${money(product.price)} per unit.`, `${item} کی قیمت فی یونٹ ${money(product.price)} روپے ہے۔`);
  }

  // Demo ledger entries never contribute to real shop POS answers.
  const entries = (await listEntries()).filter((entry) => entry.source !== "sample");
  if (query.metric === "credit") return creditAnswer(entries, query.party);
  const from = startOfPeriod(query.period);
  const item = query.item ? normalizeLedgerItem(query.item) : null;
  const matching = item
    ? entries.filter((entry) => {
      const category = query.metric === "expenses" ? expenseCategory(entry.item ?? "") ??
        (!entry.item ? expenseCategory(entry.heardText) : null) : null;
      return category === item || (entry.item && normalizeLedgerItem(entry.item) === item);
    })
    : entries;
  const summary = summarizePeriod(matching, from, Infinity, costMap(await listProducts()));
  const windowEn = { today: "Today", week: "This week", all: "All time" }[query.period];
  const windowUr = { today: "آج", week: "اس ہفتے", all: "اب تک" }[query.period];
  if (query.metric === "customers") {
    const parties = entries.flatMap((entry) => entry.createdAt >= from && entry.party ? [nameKey(entry.party)] : []);
    const count = new Set(parties).size;
    return say(`${windowEn}: ${count} distinct customers with recorded names.`, `${windowUr} ${count} گاہکوں کے نام درج ہیں۔`);
  }

  if (query.metric === "profit") {
    if (summary.profit === null && summary.salesWithoutCost > 0) {
      return say("Profit is unavailable because purchase costs are missing.", "خریداری کی لاگت درج نہیں، اس لیے منافع معلوم نہیں۔");
    }
    const suffix = summary.salesWithoutCost > 0
      ? say(" Some sales have no recorded cost.", " کچھ فروخت کی لاگت درج نہیں ہے۔")
      : say("", "");
    return say(
      `${windowEn} — gross profit: Rs ${money(summary.profit ?? 0)}.${suffix.en}`,
      `${windowUr} کا مجموعی منافع ${money(summary.profit ?? 0)} روپے ہے۔${suffix.ur}`,
    );
  }

  const amounts = {
    sales: [summary.sales, "sales", "فروخت"],
    expenses: [summary.expenses, "expenses", "اخراجات"],
    purchases: [summary.purchases, "purchases", "خریداری"],
    money_in: [summary.moneyIn, "money in", "آمدنی"],
    money_out: [summary.moneyOut, "money out", "ادائیگیاں"],
  } as const;
  const [amount, labelEn, labelUr] = amounts[query.metric];
  if (query.metric === "expenses" && item) {
    const urCategory = {gas:"گیس",electricity:"بجلی",rent:"کرایہ"}[item] ?? item;
    return say(`${windowEn} — ${item} expenses: Rs ${money(amount)}.`, `${windowUr} ${urCategory} کے اخراجات ${money(amount)} روپے ہیں۔`);
  }
  return say(`${windowEn} — ${labelEn}: Rs ${money(amount)}.`, `${windowUr} کی ${labelUr} ${money(amount)} روپے ہے۔`);
}
