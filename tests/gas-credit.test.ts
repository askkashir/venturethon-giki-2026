import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { parseUtterance } from "../src/lib/parser";
import { createPosSession } from "../src/lib/pos";
import { addEntry, clearAll, listEntries } from "../src/lib/store";
import { openDB } from "idb";
beforeEach(clearAll);

it.each(["Ahmed ko ایک ہزار پہ ادھار دیا", "احمد کو ایک ہزار پہ ادھار دیا", "Ahmad ko 1000 udhaar diya"])("keeps Ahmed's name and credit amount: %s", text => {
  expect(parseUtterance(text).fields).toMatchObject({type:"credit_given",party:"Ahmed",total:1000});
});

it.each(["gas ka bill 500 rupee", "گیس کا بل پانچ سو روپے"])("records the gas category: %s", text => {
  expect(parseUtterance(text).fields).toMatchObject({type:"expense",item:"gas",total:500});
});

it("answers only gas bills while the general expense query includes every expense", async()=>{
  const pos=createPosSession();
  for(const text of ["gas ka bill 500 rupee","گیس کا بل دو سو روپے","بجلی کا بل دو ہزار روپے"]){
    await pos.handle(text); expect((await pos.handle("haan")).kind).toBe("saved");
  }
  for(const query of ["gas ka kitna bill hai","گیس کا بل کتنا ہے"]){
    expect(await pos.handle(query)).toMatchObject({kind:"answer",message:{en:expect.stringContaining("gas expenses: Rs 700")}});
  }
  expect(await pos.handle("mera expense kya hai")).toMatchObject({message:{en:expect.stringContaining("Rs 2,700")}});
  expect(await listEntries()).toHaveLength(3);
});

it("matches legacy Urdu names and gas labels without merging unrelated expenses",async()=>{
  const base={qty:null,unit:null,unitPrice:null,party:null,heardText:"",source:"typed" as const};
  await addEntry({...base,type:"expense",item:"گیس کا بل",total:500});
  const credit = await addEntry({...base,type:"credit_given",item:null,party:"احمد",total:1000});
  const db = await openDB("bolta-khata");
  await db.put("entries",{...credit,party:"احمد"});
  db.close();
  expect((await listEntries()).find(e=>e.id===credit.id)?.party).toBe("Ahmed");
  const pos=createPosSession();
  expect(await pos.handle("Ahmed ka udhaar kitna hai")).toMatchObject({message:{en:expect.stringContaining("Rs 1,000")}});
  expect(await pos.handle("gas ka bill kitna hai")).toMatchObject({message:{en:expect.stringContaining("Rs 500")}});
});
