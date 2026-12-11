import type { EntryType, NewEntry } from "@/lib/types";

/**
 * A believable week at a small cloth shop, for the Report demo. Every entry is
 * source "sample", so the UI marks it Demo. Day 0 is today; hour is local time.
 */
type Row = [day: number, hour: number, type: EntryType, total: number, item: string | null, qty: number | null, party: string | null, heard: string];

const ROWS: Row[] = [
  [6, 10, "purchase", 12000, "suit", 10, null, "das suit khareede, barah hazaar ke"],
  [6, 13, "sale", 3000, "suit", 2, null, "do suit beche, teen hazaar ke"],
  [6, 18, "expense", 800, "bijli", null, null, "bijli ka bill aath sau"],
  [5, 11, "sale", 4500, "suit", 3, null, "teen suit beche, paintaalees sau ke"],
  [5, 18, "sale", 700, "dupatta", 2, null, "do dupatte, saat sau"],
  [5, 16, "credit_given", 2500, null, null, "Ahmed", "Ahmed ko dhai hazaar udhaar diye"],
  [4, 12, "purchase", 3000, "dupatta", 10, null, "das dupatte khareede, teen hazaar"],
  [4, 15, "sale", 1050, "dupatta", 3, null, "teen dupatte beche, saarhe das sau"],
  [4, 19, "sale", 1500, "suit", 1, null, "ek suit becha, pandrah sau"],
  [3, 10, "expense", 1200, "rickshaw", null, null, "maal ka rickshaw barah sau"],
  [3, 17, "sale", 4500, "suit", 3, null, "teen suit, paintaalees sau"],
  [3, 14, "sale", 6000, "suit", 4, null, "chaar suit beche, chhe hazaar"],
  [2, 12, "credit_received", 1000, null, null, "Ahmed", "Ahmed ne hazaar wapas diye"],
  [2, 13, "sale", 3000, "suit", 2, null, "do suit, teen hazaar"],
  [2, 17, "sale", 1400, "dupatta", 4, null, "chaar dupatte, chaudah sau"],
  [1, 11, "credit_given", 1200, null, null, "Bilal", "Bilal ko barah sau udhaar"],
  [1, 13, "sale", 3000, "suit", 2, null, "do suit, teen hazaar"],
  [1, 18, "expense", 300, "chai", null, null, "chai teen sau"],
];

export function demoWeek(now = new Date()): { input: NewEntry; createdAt: number }[] {
  return ROWS.map(([day, hour, type, total, item, qty, party, heard]) => {
    const at = new Date(now);
    at.setDate(at.getDate() - day);
    at.setHours(hour, 0, 0, 0);
    return {
      createdAt: at.getTime(),
      input: {
        type,
        total,
        item,
        qty,
        unit: null,
        unitPrice: qty ? Math.round(total / qty) : null,
        party,
        heardText: heard,
        source: "sample",
      },
    };
  });
}
