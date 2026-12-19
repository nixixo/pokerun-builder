/* global self, caches */
const PREFIX = "pokerun-guide-";
const META = `${PREFIX}metadata`;
const STATE = "/__pokerun_guide_state";
let busy = false;

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

async function state() {
  const response = await (await caches.open(META)).match(STATE);
  return response ? response.json() : null;
}
async function save(value) {
  await (await caches.open(META)).put(STATE, new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json" } }));
}
async function status() {
  const value = await state();
  if (!value) return { ready: false };
  const cache = await caches.open(value.cache);
  const keys = new Set((await cache.keys()).map((r) => r.url));
  const ready = value.core.every((url) => keys.has(new URL(url, self.location.origin).href));
  return { ready, version: value.version, images: value.images?.filter((url) => keys.has(url)).length ?? 0, totalImages: value.images?.length ?? 0 };
}
async function get(url) {
  const response = await fetch(url, { cache: "no-store", credentials: new URL(url, self.location.origin).origin === self.location.origin ? "same-origin" : "omit", signal: AbortSignal.timeout(25000) });
  if (!response.ok || response.type === "opaque") throw new Error(`No se pudo descargar ${url}`);
  return response;
}

async function download(port) {
  const manifest = await (await get("/guia-offline.json")).json();
  if (!manifest.version || !Array.isArray(manifest.core) || !manifest.core.includes("/guia") || manifest.core.some((url) => typeof url !== "string" || !url.startsWith("/") || url.startsWith("//"))) throw new Error("La descarga de la Guía no es válida.");
  const name = `${PREFIX}${manifest.version}-${Date.now()}`;
  const previous = await state();
  if (previous?.version === manifest.version && (await status()).ready) return status();
  const cache = await caches.open(name);
  try {
    let done = 0;
    // Orden secuencial para mantener acotado el uso de memoria en celulares.
    for (const url of manifest.core) {
      await cache.put(url, await get(url));
      port.postMessage({ type: "progress", done: ++done, total: manifest.core.length });
    }
    await save({ ...manifest, cache: name, images: [] });
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
  // Conserva la versión anterior para las pestañas que todavía usan sus chunks.
  for (const key of await caches.keys()) {
    if (key.startsWith(PREFIX) && ![META, name, previous?.cache].includes(key)) await caches.delete(key);
  }
  return status();
}

async function images(urls, port) {
  const value = await state();
  if (!value || !(await status()).ready) throw new Error("Descarga primero la Guía.");
  if (!Array.isArray(urls) || urls.length > 10000 || urls.some((url) => typeof url !== "string" || !url.startsWith("https://assets.fakedex.es/fakedex/z/sprites/"))) throw new Error("La lista de imágenes no es válida.");
  value.images = [...new Set(urls)];
  await save(value);
  const cache = await caches.open(value.cache);
  let next = 0, done = 0, failed = 0;
  const results = await Promise.allSettled(Array.from({ length: 4 }, async () => {
    while (next < value.images.length) {
      const url = value.images[next++];
      if (!(await cache.match(url))) {
        let response;
        try { response = await get(url); } catch { failed++; }
        // Los fallos de almacenamiento abortan; los del proveedor se pueden reintentar.
        if (response) await cache.put(url, response);
      }
      port.postMessage({ type: "progress", done: ++done, total: value.images.length, failed });
    }
  }));
  const failure = results.find((result) => result.status === "rejected");
  if (failure) throw failure.reason;
  return status();
}

self.addEventListener("message", (event) => {
  const port = event.ports[0];
  if (!port) return;
  event.waitUntil((async () => {
    const command = event.data?.command;
    const mutates = ["download", "images", "remove"].includes(command);
    if (mutates && busy) { port.postMessage({ type: "error", message: "Ya hay una descarga en curso en otra pestaña." }); return; }
    if (mutates) busy = true;
    try {
      let result;
      if (command === "status") result = await status();
      else if (command === "download") result = await download(port);
      else if (command === "images") result = await images(event.data.urls, port);
      else if (command === "remove") {
        for (const key of await caches.keys()) if (key.startsWith(PREFIX)) await caches.delete(key);
        result = { ready: false };
      } else throw new Error("Acción desconocida.");
      port.postMessage({ type: "done", result });
    } catch (error) {
      port.postMessage({ type: "error", message: error.name === "QuotaExceededError" ? "No queda espacio en el teléfono. Libera espacio y vuelve a intentarlo." : "No se pudo completar la descarga. Revisa tu conexión y vuelve a intentarlo; la copia anterior se conserva." });
    } finally { if (mutates) busy = false; }
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const local = url.origin === self.location.origin;
  const navigation = local && request.mode === "navigate" && url.pathname.replace(/\/$/, "") === "/guia";
  const asset = local && (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/generated/") || ["/logo.png", "/mapa.png", "/manifest.webmanifest"].includes(url.pathname));
  const sprite = url.href.startsWith("https://assets.fakedex.es/fakedex/z/sprites/");
  if (!navigation && !asset && !sprite) return;
  event.respondWith((async () => {
    const value = await state();
    if (value) {
      const cacheKey = navigation ? "/guia" : local ? url.pathname : request.url;
      const cached = await (await caches.open(value.cache)).match(cacheKey);
      if (cached) return cached;
      // Una pestaña antigua puede pedir chunks de la versión anterior.
      if (asset && url.pathname.startsWith("/_next/static/")) {
        for (const name of await caches.keys()) {
          if (name.startsWith(PREFIX) && name !== META) {
            const old = await (await caches.open(name)).match(url.pathname);
            if (old) return old;
          }
        }
      }
    }
    return fetch(request);
  })());
});
