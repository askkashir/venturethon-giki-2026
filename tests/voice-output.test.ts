import { afterEach, expect, it, vi } from "vitest";
import { speakPosResponse } from "../src/lib/pos/voice-output";
afterEach(()=>vi.unstubAllGlobals());
it("can read English answers with a local English voice even without an installed Urdu voice",()=>{
  const speak=vi.fn();
  vi.stubGlobal("window",{navigator:{language:"en-PK"},SpeechSynthesisUtterance:class{constructor(public text:string){}},speechSynthesis:{getVoices:()=>[{lang:"en-US",localService:true}],speak,cancel:vi.fn()}});
  expect(speakPosResponse("Ahmed's credit is Rs 1000.","en")).toBe(true);
  expect(speak).toHaveBeenCalledOnce();
  expect(speakPosResponse("احمد","ur")).toBe(false);
});
