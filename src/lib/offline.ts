interface CacheState {
  offlineReady: boolean;
  modelCached: boolean;
}

const state: CacheState = { offlineReady: false, modelCached: false };
let registration: Promise<boolean> | undefined;

function updateState(data: unknown): void {
  if (typeof data !== "object" || data === null || !("kind" in data) || data.kind !== "bolta-khata-cache") return;
  state.offlineReady = "offlineReady" in data && data.offlineReady === true;
  state.modelCached = "modelCached" in data && data.modelCached === true;
}

export function getOfflineState(): CacheState {
  return { ...state };
}

async function register(): Promise<boolean> {
  const serviceWorker = navigator.serviceWorker;
  serviceWorker.addEventListener("message", (event: MessageEvent<unknown>) => updateState(event.data));
  const result = await serviceWorker.register("/sw.js");
  const worker = result.installing ?? result.waiting ?? result.active;
  if (!worker) return false;
  await new Promise<void>((resolve, reject) => {
    const check = () => {
      if (worker.state === "activated" || worker.state === "redundant") {
        worker.removeEventListener("statechange", check);
        if (worker.state === "activated") resolve();
        else reject(new Error("The offline app shell could not be installed."));
      }
    };
    worker.addEventListener("statechange", check);
    check();
  });

  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const finish = () => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(state.offlineReady);
    };
    const timeout = setTimeout(finish, 3000);
    channel.port1.onmessage = (event: MessageEvent<unknown>) => {
      updateState(event.data);
      finish();
    };
    worker.postMessage("bolta-khata-cache", [channel.port2]);
  });
}

/** Registers the production service worker and checks that the app shell is cached. */
export async function registerServiceWorker(): Promise<boolean> {
  if (process.env.NODE_ENV !== "production" || typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return false;
  }
  registration ??= register().catch(() => false);
  const ready = await registration;
  if (!ready) registration = undefined;
  return ready;
}

if (typeof window !== "undefined" && process.env.NODE_ENV === "production") {
  // The exported and client-only entry points share the same registration promise.
  if (document.readyState === "complete") void registerServiceWorker();
  else window.addEventListener("load", () => { void registerServiceWorker(); }, { once: true });
}
