"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TopBar } from "@/components/app/TopBar";
import { NavTabs, type Tab } from "@/components/app/NavTabs";
import { TodayView, STAMP_MS } from "@/components/app/TodayView";
import { EntriesView } from "@/components/app/EntriesView";
import { ReportView } from "@/components/app/ReportView";
import { SpeakDock } from "@/components/app/SpeakDock";
import { EntrySheet, type EntrySheetMode } from "@/components/app/EntrySheet";
import { SampleSheet } from "@/components/app/SampleSheet";
import { ClearSheet } from "@/components/app/ClearSheet";
import { Toast, type ToastMessage } from "@/components/app/Toast";
import { ReplyCard } from "@/components/app/ReplyCard";
import { useLang } from "@/hooks/useLang";
import { useOnline } from "@/hooks/useOnline";
import { useEntries, startOfDay } from "@/hooks/useEntries";
import { useProducts } from "@/hooks/useProducts";
import { ProductsView } from "@/components/app/ProductsView";
import { DEMO_PRODUCTS, parseWithCatalog } from "@/lib/catalog-match";
import { listProducts, setProductCost, setProductPrice, setProductStock } from "@/lib/store";
import { useSpeak } from "@/hooks/useSpeak";
import { costMap, summarizeDay, weekReport } from "@/lib/ledger";
import { parseUtterance } from "@/lib/parser";
import { createPosSession, type PosReply } from "@/lib/pos";
import { speakPosResponse, stopPosSpeech } from "@/lib/pos/voice-output";
import { addEntry, clearAll, deleteEntry, updateEntry } from "@/lib/store";
import { isModelReady, transcribe } from "@/lib/speech/engine";
import { loadSampleAudio } from "@/lib/samples";
import { recordTiming } from "@/lib/device-meter";
import { demoWeek } from "@/content/demoWeek";
import type { CreditBalance, Entry, NewEntry, ParseResult, Sample } from "@/lib/types";

type OpenSheet =
  | { kind: "entry"; mode: EntrySheetMode; parse?: ParseResult; entry?: Entry; prefill?: { type: "credit_received"; party: string; total: string }; source: NewEntry["source"] }
  | { kind: "samples" }
  | { kind: "clear" }
  | null;

export default function AppScreen() {
  const { lang, toggle } = useLang();
  const online = useOnline();
  const [tab, setTab] = useState<Tab>("today");
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  useEffect(() => setSaveError(null), [sheet]);
  const clearToast = useCallback(() => setToast(null), []);

  // One live list for everything; each screen takes the slice it needs.
  const all = useEntries(0);
  const products = useProducts();
  const today = useMemo(() => (all ? all.filter((e) => e.createdAt >= startOfDay()) : null), [all]);
  // Pass the full ledger: earlier purchases are the cost history behind today's profit.
  const summary = useMemo(() => summarizeDay(all ?? [], new Date(), costMap(products ?? [])), [all, products]);
  const report = useMemo(() => (all ? weekReport(all, new Date(), costMap(products ?? [])) : null), [all, products]);

  // Tick once a second while a stamp is showing, so it goes away on time.
  const [now, setNow] = useState(() => Date.now());
  const newest = today?.[0]?.createdAt ?? 0;
  useEffect(() => {
    setNow(Date.now());
    if (Date.now() - newest > STAMP_MS) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [newest]);

  // One command session per screen: it holds at most one draft (price, stock) until "haan".
  const pos = useRef<ReturnType<typeof createPosSession> | null>(null);
  pos.current ??= createPosSession();
  const [reply, setReply] = useState<Exclude<PosReply, { kind: "entry" }> | null>(null);
  const langRef = useRef(lang);
  langRef.current = lang;

  const confirmText = useCallback(async (text: string, source: NewEntry["source"]) => {
    const t0 = performance.now();
    let answer: PosReply;
    try {
      answer = await pos.current!.handle(text, source);
    } catch {
      // The command layer failed: the plain confirm card still works.
      answer = { kind: "entry", entry: parseUtterance(text), source, canConfirmByVoice: false, message: { ur: "", en: "" } };
    }
    recordTiming("parse", performance.now() - t0);
    if (answer.kind === "entry") {
      // Ordinary entries are saved from the editable card, never by a stray "haan".
      pos.current!.reset();
      setReply(null);
      // A catalog product named in the sentence ("black carpet", "4 liter box") wins over the parser's guess.
      const entry = parseWithCatalog(text, await listProducts().catch(() => []));
      setSheet({ kind: "entry", mode: "confirm", parse: entry, source: answer.source });
      return;
    }
    setSheet(null);
    setReply(answer);
    speakPosResponse(answer.message[langRef.current], langRef.current);
  }, []);

  const addDemoProducts = useCallback(async () => {
    for (const p of DEMO_PRODUCTS) {
      await setProductPrice(p.item, p.price);
      await setProductStock(p.item, p.stock);
      await setProductCost(p.item, p.cost);
    }
    setToast({ id: Date.now(), key: "demoProductsAdded" });
  }, []);

  // Shelves seeded before cost prices existed get the demo costs, so profit is not "unknown".
  useEffect(() => {
    if (!products) return;
    for (const p of products) {
      const demo = DEMO_PRODUCTS.find((d) => d.item === p.item);
      if (demo && p.cost == null) void setProductCost(p.item, demo.cost);
    }
  }, [products]);

  // First visit: start with the demo shelf so a judge can sell "black carpet" at once.
  useEffect(() => {
    if (products === null || products.length > 0 || localStorage.getItem("bk-seeded")) return;
    localStorage.setItem("bk-seeded", "1");
    void addDemoProducts();
  }, [products, addDemoProducts]);

  const closeReply = () => {
    stopPosSpeech();
    pos.current!.reset();
    setReply(null);
  };

  const speak = useSpeak(
    (text) => void confirmText(text, "voice"),
    () => setSheet({ kind: "entry", mode: "type", source: "typed" }),
  );

  const save = async (input: NewEntry) => {
    const current = sheet;
    let saved: Entry;
    try {
      if (current?.kind === "entry" && current.mode === "edit" && current.entry) {
        await updateEntry(current.entry.id, input);
        setSheet(null);
        setToast({ id: Date.now(), key: "saved" });
        return;
      }
      saved = await addEntry(input);
    } catch (error) {
      // e.g. a sale larger than the recorded stock. Keep the card open so nothing is lost.
      setSaveError(error instanceof Error ? error.message : "");
      return;
    }
    setSheet(null);
    setTab("today");
    setToast({ id: Date.now(), key: "saved", onUndo: () => void deleteEntry(saved.id) });
  };

  const pickSample = async (sample: Sample) => {
    setSheet(null);
    let text = sample.expectedText;
    if (isModelReady()) {
      try {
        const audio = await loadSampleAudio(sample);
        const heard = (await transcribe(audio)).text.trim();
        if (heard) text = heard;
      } catch {
        // The written transcript still lets the demo go on.
      }
    }
    confirmText(text, "sample");
  };

  const fillDemoWeek = async () => {
    setSheet(null);
    for (const { input, createdAt } of demoWeek()) await addEntry(input, { createdAt });
    setTab("report");
    setToast({ id: Date.now(), key: "demoWeekAdded" });
  };

  const paidBack = (c: CreditBalance) =>
    setSheet({ kind: "entry", mode: "type", prefill: { type: "credit_received", party: c.party, total: String(c.owed) }, source: "typed" });

  return (
    <main className="mx-auto flex h-dvh w-full max-w-md flex-col">
      <TopBar lang={lang} online={online} onToggleLang={toggle} />
      <NavTabs tab={tab} lang={lang} onChange={setTab} />

      {tab === "today" && (
        <TodayView lang={lang} entries={today} summary={summary} now={now} onSelect={(entry) => setSheet({ kind: "entry", mode: "edit", entry, source: entry.source })} />
      )}
      {tab === "entries" && (
        <EntriesView lang={lang} entries={all} onSelect={(entry) => setSheet({ kind: "entry", mode: "edit", entry, source: entry.source })} />
      )}
      {tab === "products" && <ProductsView lang={lang} products={products} onAddDemo={addDemoProducts} />}
      {tab === "report" && (
        <ReportView lang={lang} report={report} model={speak.model} onPaidBack={paidBack} onClear={() => setSheet({ kind: "clear" })} />
      )}

      {tab !== "report" && (
        <div className="mx-3">
          {reply && (
            <ReplyCard
              reply={reply}
              lang={lang}
              onYes={() => void confirmText("haan", "typed")}
              onNo={() => void confirmText("nahi", "typed")}
              onClose={closeReply}
            />
          )}
          <SpeakDock
            lang={lang}
            state={speak.state}
            model={speak.model}
            level={speak.level}
            onPress={() => {
              stopPosSpeech();
              speak.press();
            }}
            onRelease={speak.release}
            onTypeInstead={() => setSheet({ kind: "entry", mode: "type", source: "typed" })}
            onTrySample={() => setSheet({ kind: "samples" })}
          />
        </div>
      )}

      <Toast toast={toast} lang={lang} onDone={clearToast} />

      {sheet?.kind === "entry" && (
        <EntrySheet
          key={sheet.entry?.id ?? sheet.parse?.heardText ?? sheet.mode}
          mode={sheet.mode}
          lang={lang}
          parse={sheet.parse}
          entry={sheet.entry}
          prefill={sheet.prefill}
          source={sheet.source}
          onSave={save}
          onClose={() => setSheet(null)}
          saveError={saveError}
          products={products}
          onCommand={sheet.mode === "type" ? (text) => void confirmText(text, "typed") : undefined}
          onAgain={sheet.mode === "confirm" ? () => setSheet(null) : undefined}
          onDelete={
            sheet.entry
              ? async () => {
                  const id = sheet.entry!.id;
                  setSheet(null);
                  await deleteEntry(id);
                  setToast({ id: Date.now(), key: "deleted" });
                }
              : undefined
          }
        />
      )}
      {sheet?.kind === "samples" && <SampleSheet lang={lang} onPick={pickSample} onDemoWeek={fillDemoWeek} onClose={() => setSheet(null)} />}
      {sheet?.kind === "clear" && (
        <ClearSheet
          lang={lang}
          onClose={() => setSheet(null)}
          onConfirm={async () => {
            setSheet(null);
            await clearAll();
            setToast({ id: Date.now(), key: "allCleared" });
          }}
        />
      )}
    </main>
  );
}
