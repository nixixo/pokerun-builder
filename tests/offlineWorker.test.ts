import { test } from "node:test";
import { equal, ok } from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

async function entorno() {
  const origin = "https://guia.test";
  const stores = new Map<string, Map<string, Response>>();
  const handlers = new Map<string, (event: unknown) => void>();
  const absolute = (value: string) => new URL(value, origin).href;
  let manifest = { version: "v1", core: ["/guia", "/data.json", "/_next/static/map.js"] };
  const failures = new Set<string>();
  const cacheStorage = {
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    open: async (name: string) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const cache = stores.get(name)!;
      return {
        match: async (key: string) => cache.get(absolute(key))?.clone(),
        put: async (key: string, value: Response) => { cache.set(absolute(key), value.clone()); },
        keys: async () => [...cache.keys()].map((url) => ({ url })),
      };
    },
  };
  const self = { location: { origin }, addEventListener: (type: string, fn: (event: unknown) => void) => handlers.set(type, fn), clients: { claim: async () => {} }, skipWaiting: async () => {} };
  runInNewContext(await readFile("scripts/offline/service-worker.js", "utf8"), {
    GAME: { prefix: "pokerun-guide-", route: "/guia", manifest: "/guia-offline.json", map: "mapa.png", sprites: "https://assets.fakedex.es/fakedex/z/sprites/" },
    self, caches: cacheStorage, URL, Response, AbortSignal,
    fetch: async (url: string | { url: string }) => {
      const key = typeof url === "string" ? url : url.url;
      if (failures.has(key)) throw new Error("sin red");
      return new Response(key === "/guia-offline.json" ? JSON.stringify(manifest) : key === "/guia" ? `Guía ${manifest.version}` : "archivo", { status: 200 });
    },
  });
  async function command(command: string, urls?: string[]) {
    const messages: { type: string; result?: { ready: boolean; images: number; totalImages: number; version: string }; message?: string }[] = [];
    let pending: Promise<unknown> = Promise.resolve();
    handlers.get("message")!({ data: { command, urls }, ports: [{ postMessage: (message: typeof messages[number]) => messages.push(message) }], waitUntil: (promise: Promise<unknown>) => { pending = promise; } });
    await pending;
    return messages.at(-1)!;
  }
  async function request(url: string, mode = "navigate") {
    let result: Promise<Response> | undefined;
    handlers.get("fetch")!({ request: { method: "GET", mode, url: absolute(url) }, respondWith: (promise: Promise<Response>) => { result = promise; } });
    return result;
  }
  return { command, request, stores, failures, setManifest: (value: typeof manifest) => { manifest = value; } };
}

test("descarga verificada, actualización interrumpida y eliminación conservan las cachés ajenas", async () => {
  const env = await entorno();
  env.stores.set("otra-app", new Map());
  equal((await env.command("status")).result?.ready, false);
  equal((await env.command("download")).result?.ready, true);
  equal(await (await env.request("/guia"))?.text(), "Guía v1");
  equal(await (await env.request("/_next/static/map.js?dpl=123", "cors"))?.text(), "archivo");
  env.setManifest({ version: "v2", core: ["/guia", "/fallo.json"] });
  env.failures.add("/fallo.json");
  equal((await env.command("download")).type, "error");
  equal((await env.command("status")).result?.version, "v1");
  equal(await (await env.request("/guia"))?.text(), "Guía v1");
  env.failures.clear();
  equal((await env.command("download")).result?.version, "v2");
  equal(await (await env.request("/guia"))?.text(), "Guía v2");
  equal(await env.request("/", "navigate"), undefined);
  await env.command("remove");
  equal((await env.command("status")).result?.ready, false);
  // Consultar el estado crea una caché de metadatos vacía, sin descarga.
  equal([...env.stores.keys()].filter((key) => key !== "pokerun-guide-metadata").length, 1);
  ok(env.stores.has("otra-app"));
});

test("las imágenes fallidas quedan pendientes y se reintentan sin perder la Guía", async () => {
  const env = await entorno();
  await env.command("download");
  const image = "https://assets.fakedex.es/fakedex/z/sprites/Front/001.png";
  env.failures.add(image);
  const parcial = await env.command("images", [image]);
  equal(parcial.result?.images, 0);
  equal(parcial.result?.totalImages, 1);
  equal(parcial.result?.ready, true);
  env.failures.clear();
  equal((await env.command("images", [image])).result?.images, 1);
  equal(await (await env.request(image, "cors"))?.text(), "archivo");
  equal((await env.command("images", ["https://otro.test/imagen.png"])).type, "error");
});
