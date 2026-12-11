const CACHE_PREFIX = "bolta-khata-";
const CACHE = `${CACHE_PREFIX}v1`;
const APP = "/app";
const SAMPLES = ["/samples/01.wav", "/samples/04.wav", "/samples/08.wav"];
const MODEL = [
  "/models/shruti-ur/frontend.onnx",
  "/models/shruti-ur/encoder.onnx",
  "/models/shruti-ur/decoder.onnx",
  "/models/shruti-ur/shruti.json",
  "/models/ort/ort-wasm-simd-threaded.mjs",
  "/models/ort/ort-wasm-simd-threaded.wasm",
];
let shellUpdate;

function staticPaths(text) {
  return [...new Set(text.match(/\/_next\/static\/[a-zA-Z0-9._/-]+/g) ?? [])];
}

function styleAssets(text, filename) {
  const base = new URL(filename, self.location.origin);
  return [...text.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/g)]
    .map((match) => new URL(match[1], base))
    .filter((url) => url.origin === self.location.origin && url.pathname.startsWith("/_next/static/"))
    .map((url) => url.pathname);
}

async function refreshShell() {
  const cache = await caches.open(CACHE);
  const fresh = await fetch(APP, { cache: "reload" });
  if (!fresh.ok) throw new Error(`App shell download failed (HTTP ${fresh.status}).`);
  const html = await fresh.clone().text();
  const previous = await cache.match(APP);
  if (previous && (await previous.text()) === html) return;

  const staticFiles = staticPaths(html);
  const styles = staticFiles.filter((path) => path.endsWith(".css"));
  await cache.addAll([...staticFiles, ...SAMPLES]);
  const scripts = staticFiles.filter((path) => path.endsWith(".js"));
  const [fonts, captureWorklets] = await Promise.all([
    Promise.all(styles.map(async (style) => styleAssets(await (await cache.match(style)).text(), style))),
    Promise.all(scripts.map(async (script) => staticPaths(await (await cache.match(script)).text())
      .filter((path) => path.includes("/capture.worklet.")))),
  ]);
  const extraFiles = [...new Set([...fonts.flat(), ...captureWorklets.flat()])]
    .filter((path) => !staticFiles.includes(path));
  if (extraFiles.length) await cache.addAll(extraFiles);
  await cache.put(APP, fresh);
}

function warmShell() {
  shellUpdate ??= refreshShell().finally(() => { shellUpdate = undefined; });
  return shellUpdate;
}

async function status() {
  const cache = await caches.open(CACHE);
  const paths = [APP, ...MODEL];
  const [shell, ...model] = await Promise.all(paths.map((path) => cache.match(path, { ignoreVary: true })));
  return { kind: "bolta-khata-cache", offlineReady: Boolean(shell), modelCached: model.every(Boolean) };
}

async function publishStatus() {
  const state = await status();
  const windows = await self.clients.matchAll({ type: "window" });
  for (const client of windows) client.postMessage(state);
}

self.addEventListener("install", (event) => {
  event.waitUntil(warmShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
    await publishStatus();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "bolta-khata-cache") {
    event.waitUntil(status().then((state) => (event.ports[0] ?? event.source)?.postMessage(state)));
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || request.headers.has("range")) return;

  if (request.mode === "navigate" && (url.pathname === APP || url.pathname === APP + "/")) {
    event.waitUntil(warmShell().catch(() => {}));
    event.respondWith(caches.open(CACHE).then(async (cache) => (await cache.match(APP)) ?? fetch(request)));
    return;
  }

  if (!["/_next/static/", "/models/", "/samples/"].some((prefix) => url.pathname.startsWith(prefix))) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request);
    if (saved) return saved;
    const response = await fetch(request);
    if (response.ok && response.status === 200) {
      const copy = response.clone();
      try {
        await cache.put(request, copy);
        if (MODEL.includes(url.pathname)) await publishStatus();
      } catch {
        // A full cache should leave the online request usable.
      }
    }
    return response;
  })());
});
