import { packages, keys, guideKeys } from "../scripts/guide-packages.mjs";
import { test } from "node:test";
import { equal, ok } from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

test("el paquete offline se publica aunque Vercel haya movido el HTML del build", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "pokerun-offline-build-"));
  try {
    const fixtures: Record<string, string> = {
      ".next/static/chunks/stale.js": "caché de un build anterior",
      "provider-output/map.js": "mapa diferido publicado",
      "public/generated/pokemon_z_guia.json": "[]",
      "public/logo.png": "logo",
      "public/mapa.png": "mapa",
      "scripts/offline/service-worker.js": "// worker de prueba",
    };
    for (const {catalog,config} of packages(true)) {
      for (const key of keys) fixtures["public/generated/" + catalog[key]] = "[]";
      for (const key of guideKeys) fixtures["public/generated/" + (config[key as keyof typeof config] ?? "empty-zones.json")] = "[]";
    }
    for (const [file, content] of Object.entries(fixtures)) {
      await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
      await writeFile(path.join(dir, file), content);
    }
    // El proveedor recibe el manifiesto y el worker antes de empaquetar.
    const provider = path.join(dir, "provider.mjs");
    await writeFile(provider, `import {readFile} from 'node:fs/promises'; export default {name:'fixture', onBuildComplete:async({outputs})=>{
      const manifest=JSON.parse(await readFile(outputs.staticFiles.find(f=>f.pathname==='/guia-offline.json').filePath,'utf8'));
      if(!manifest.core.includes('/_next/static/immutable/chunks/map.js')) throw Error('rutas incorrectas');
    }};`);
    const adapterUrl = new URL("../scripts/offline/adapter.mjs", import.meta.url).href;
    const code = `import adapter from ${JSON.stringify(adapterUrl)};
      await adapter.onBuildComplete({projectDir:process.cwd(),buildId:'build-fixture',outputs:{staticFiles:[{pathname:'/_next/static/immutable/chunks/map.js',filePath:'provider-output/map.js'}]}});`;
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", code], {
      cwd: dir, env: { ...process.env, NEXT_PUBLIC_TEST_CATALOG: "1", NEXT_ADAPTER_PATH: provider }, encoding: "utf8",
    });
    equal(result.status, 0, result.stderr);
    const manifest = JSON.parse(await readFile(path.join(dir, "public/guia-offline.json"), "utf8"));
    for (const url of ["/guia", "/manifest.webmanifest", "/_next/static/immutable/chunks/map.js", "/generated/pokemon_z_guia.json"]) ok(manifest.core.includes(url));
    equal(manifest.core.includes("/_next/static/chunks/stale.js"), false);
    const other = JSON.parse(await readFile(path.join(dir,"public/offline-catalog-test-offline.json"), "utf8"));
    ok(other.core.includes("/j/catalog-test/guia"));
    ok(other.core.includes("/generated/catalog-test/moves.json"));
    equal(other.core.includes("/generated/pokemon_z_guia.json"), false);
    equal(manifest.core.includes("/generated/catalog-test/moves.json"), false);
    ok((await readFile(path.join(dir, "public/guia-sw.js"), "utf8")).includes("// worker de prueba"));
  } finally { await rm(dir, { recursive: true, force: true }); }
});
