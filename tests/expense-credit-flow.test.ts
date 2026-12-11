import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { createPosSession } from "../src/lib/pos";
import { clearAll, listEntries } from "../src/lib/store";

beforeEach(clearAll);

it("saves Urdu electricity expenses and answers category and total questions", async () => {
  const session = createPosSession();
  expect((await session.handle("بجلی کا بل دو ہزار روپے ادا کیا")).kind).toBe("entry");
  expect((await session.handle("ہاں")).kind).toBe("saved");
  expect((await session.handle("دکان کا کرایہ تین ہزار روپے دیا")).kind).toBe("entry");
  expect((await session.handle("ہاں")).kind).toBe("saved");
  expect(await session.handle("بجلی کا بل کتنا ہے")).toMatchObject({
    kind: "answer", message: { en: expect.stringContaining("Rs 2,000") },
  });
  expect(await session.handle("mera expense kya hai")).toMatchObject({
    kind: "answer", message: { en: expect.stringContaining("Rs 5,000") },
  });
  expect(await listEntries()).toHaveLength(2);
});

it("records Ahmed's Urdu credit and answers a Roman name without changing data", async () => {
  const session = createPosSession();
  expect((await session.handle("احمد کو دو ہزار روپے ادھار دیے")).kind).toBe("entry");
  expect((await session.handle("ہاں")).kind).toBe("saved");
  expect(await session.handle("Ahmed ka udhaar kitna hai")).toMatchObject({
    kind: "answer", message: { en: expect.stringContaining("Rs 2,000") },
  });
  expect(await listEntries()).toHaveLength(1);
});
