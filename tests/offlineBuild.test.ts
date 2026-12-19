import { test } from "node:test";
import { equal, ok } from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

test("el paquete offline se publica aunque Vercel haya movido el HTML del build", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "pokerun-offline-build-"));
  try {
    const fixtures = {
      ".next/static/chunks/stale.js": "caché de un build anterior",
      ".vercel/output/static/_next/static/immutable/chunks/map.js": "mapa diferido publicado",
      "public/generated/pokemon_z_guia.json": "[]",
      "public/logo.png": "logo",
      "public/mapa.png": "mapa",
      "scripts/offline/service-worker.js": "// worker de prueba",
    };
    for (const [file, content] of Object.entries(fixtures)) {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await writeFile(path.join(dir, file), content);
    }
    const result = spawnSync(process.execPath, [path.resolve("scripts/build-offline.mjs")], {
      cwd: dir, env: { ...process.env, VERCEL: "1", VERCEL_URL: "release.test" }, encoding: "utf8",
    });
    equal(result.status, 0, result.stderr);
    const manifest = JSON.parse(await readFile(path.join(dir, ".vercel/output/static/guia-offline.json"), "utf8"));
    for (const url of ["/guia", "/manifest.webmanifest", "/_next/static/immutable/chunks/map.js", "/generated/pokemon_z_guia.json"]) ok(manifest.core.includes(url));
    equal(manifest.core.includes("/_next/static/chunks/stale.js"), false);
    equal(await readFile(path.join(dir, "public/guia-sw.js"), "utf8"), await readFile(path.join(dir, ".vercel/output/static/guia-sw.js"), "utf8"));
  } finally { await rm(dir, { recursive: true, force: true }); }
});
