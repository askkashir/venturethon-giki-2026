# Idea review: voice ledger for small shopkeepers (draft, not final)

## The idea as Raja described it
Shopkeepers (cloth, crochet sellers, market stalls, any small shop) sell, spend the cash on
more stock, and never know what they earned or which items make money. They will not type
or fill forms. They hold a mic button, say in Urdu what happened ("3 suit beche 4500 ke"),
and the AI records it. A very simple dashboard shows what came in, what went out, profit.

## What is strong
- Real problem, and Raja knows real users, so we can test with one tonight and call the
  Value "tested", not "estimated".
- Voice removes two barriers at once: literacy and language.
- The demo is easy to understand: speak, and a ledger line appears. Judges get it in 5 seconds.
- It is narrow and concrete, not "ChatGPT in Urdu".

## What is weak, and the fix I suggest
| Problem | Why it matters | Suggested change |
|---|---|---|
| Apps already exist: DigiKhata, Easy Khata / Udhaar Book, Oscar Udhaar | Judges will ask "how is this different?" | They are form-and-tap apps focused on credit (udhaar). Our angle: **zero typing** and **profit**, not just credit. Say this in the pitch. |
| "Offline LLM that translates Urdu" | Offline Urdu speech in a browser needs WebGPU and a 30-250 MB model download. Cheap Androids often lack WebGPU, and the download breaks the affordability story. Not buildable well in 6 hours. | **Offline-first, not offline-only.** Recording and the ledger work with no signal; voice notes queue and get understood when signal returns. Taps work fully offline. Be honest about this in the UI. |
| Translate to English, then enter | A second step adds errors and time. | Go straight from Urdu speech to a structured entry (type, item, quantity, price). English only for the judge-facing toggle. |
| "Full system": inventory, VAT, tax, in/out flows | Far too big for 6 hours, and most of these shops are not VAT-registered. | Core: voice entry for 4 types (sale, stock bought, expense, udhaar). Daily total: money in, money out, what's left. Cut inventory and tax. |
| Profit needs cost price | If he says only the sale price, we can't know the profit. | Use cost from earlier "stock bought" entries for the same item; if none, show money in vs money out for the day, and ask once "yeh kitne ka aaya tha?" (what did it cost?). |
| AI mishears a number | Wrong books destroy trust. | Every entry shows a big confirmation card and is read back aloud; one tap to fix or redo before it is saved. |
| "Anyone with a shop" | Too vague for the Who line. | Pick one group to name (e.g. small cloth and market shopkeepers, or women selling crochet from home). The app can still work for all. |

## Value measure (pick one)
- **Time to record a sale:** voice (~5 s) vs typing in a khata app (~30 s). We can time this
  tonight with a real shopkeeper over WhatsApp, so it can be "tested".
- Or: share of a day's sales actually recorded (needs a full day; would be "estimated").

## Speech in (Claude does not do speech)
Choose in the first 30 minutes of building, test with real Urdu numbers:
Uplift AI Scribe (Pakistani, Urdu), Soniox, or the free browser speech recognizer (ur-PK,
Chrome on Android, needs signal). Claude then turns the Urdu text into a validated entry.

## Sources
- [DigiKhata on ProPakistani](https://propakistani.pk/2021/09/15/whats-so-trendy-about-digikhata-a-free-pakistani-business-management-app/amp/)
- [Udhaar Book / Easy Khata (App Store)](https://apps.apple.com/us/app/udhaarbook/id1542333203)
- [Kiryana stores record only credit (Profit)](https://profit.pakistantoday.com.pk/2022/09/18/help-is-here-but-will-kiryana-stores-take-it)
- [Oscar Udhaar app (Tribune)](https://tribune.com.pk/story/2153397/budding-developers-help-kiryana-store-owners-count-every-penny?amp=1)
- [Informal retail economy (Tribune)](https://tribune.com.pk/story/2584434/informal-retail-economys-blind-spot?amp=1)
- [Whisper in the browser (whisper-web)](https://github.com/xenova/whisper-web)
- [Shruti Urdu offline model](https://huggingface.co/udgamlabs/shruti-urdu)
- [Urdu ASR benchmark (arXiv)](https://arxiv.org/html/2409.11252v1)
