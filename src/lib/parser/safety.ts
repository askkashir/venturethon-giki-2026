import { normalizeWord } from "./numbers";

const questions = new Set("what how which when why tell show check report kitna kitni kitnay kitne batao bataen bataiye dikhao dikhaen kya kis kaun بتاؤ بتائیں بتاو دکھاؤ دکھائیں کتنا کتنی کتنے کون کیا کس".split(" "));
const negations = new Set("no not dont never nahi nahin naheen مت نہیں نہ".split(" "));
const priceWords = new Set("price prices qeemat qimat keemat kimmat rate قیمت دام ریٹ".split(" "));
const stockWords = new Set("stock inventory stok اسٹاک سٹاک ذخیرہ".split(" "));
const changes = new Set("set put update change make fix kar karo kardo kardain badal badlo badlein barhao badhao ghata ghatao kam لگاؤ مقرر تبدیل بدل بدلو بڑھاؤ بڑھا گھٹا گھٹاؤ کم کر کرو کریں کردو کردیں".split(" "));

/**
 * Longest sentence the app will read, in characters. A real shop sentence ("teen suit beche paintaalees sau ke")
 * is under 60. Security review SA-02 (Cloudflare security-audit skill method, medium depth) measured 40 KB of text
 * taking about 0.4 s on a laptop, so an unbounded box could freeze a low-end phone. The cap is generous, not strict.
 */
export const MAX_TEXT_LENGTH = 300;

/** The entry editor must not bypass the command session's question/negation checks. */
export function isLedgerStatement(text: string): boolean {
  if (/[?؟]/u.test(text)) return false;
  const words = normalizeWord(text).replace(/\bdon['’]t\b/g, "dont").match(/[\p{L}\p{M}]+/gu) ?? [];
  const phrase = words.join(" ");
  if (words.some((word) => negations.has(word))) return false;
  // The item "red mat" is valid. Only "mat" before an instruction means "don't".
  if (/(?:^| )mat (?:kar|karo|kardo|karna|do|dena|de|dein|bhejo|badlo|badal|badlein|badhao|barhao|ghatao|hatao|nikalo|lagao|rakho|becho)(?: |$)/u.test(phrase)) return false;
  if (/(?:^| )na (?:karo|karna)(?: |$)/u.test(phrase)) return false;
  if (words.some((word, index) => questions.has(word) && !(word === "کیا" && words[index - 1] === "ادا"))) return false;
  if (/^(?:(?:can|could|would|should|did|does|is|are)\b|do (?:i|we|you|they)\b)/u.test(phrase)) return false;
  const catalogTopic = words.some((word) => priceWords.has(word) || stockWords.has(word));
  if (catalogTopic && words.some((word) => changes.has(word))) return false;
  return true;
}
