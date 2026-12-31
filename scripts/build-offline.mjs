import { packages, keys, guideKeys } from "./guide-packages.mjs";
import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";

async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory() ? files(path.join(dir, entry.name)) : path.join(dir, entry.name)))).flat();
}

// El adaptador proporciona rutas y archivos definitivos antes de empaquetarlos.
// En un build local se usa el directorio estático normal de Next.
export async function buildOffline({ staticFiles, buildId } = {}) {
  const clientAssets = staticFiles
    ? staticFiles.filter(({ pathname }) => pathname.startsWith("/_next/static/") && /\.(js|css|woff2?)$/.test(pathname)).map(({ pathname, filePath }) => ({ url: pathname, file: filePath }))
    : (await files(".next/static")).filter((f) => /\.(js|css|woff2?)$/.test(f)).map((file) => ({ file, url: `/_next/static/${path.relative(".next/static", file).replaceAll("\\", "/")}` }));
  const output = [];
  for (const { id, catalog, config, legacy, route, prefix } of packages()) {
    if (!config.offline) continue;
    const data = [...keys.map(key => catalog[key]), ...guideKeys.map(key => config[key] ?? "empty-zones.json")];
    const assets = [
      ...clientAssets,
      ...data.map(file => "generated/" + file).concat("logo.png", config.map ?? [])
        .map(name => ({ url: "/" + name, file: path.join("public", name) })),
    ];
    const manifest = prefix + "-offline.json";
    const script = prefix + "-sw.js";
    const settings = {
      prefix: legacy ? "pokerun-guide-" : "pokerun:" + id + ":",
      manifest: "/" + manifest, route, map: config.map, sprites: config.spritePrefix,
    };
    const worker = "const GAME = " + JSON.stringify(settings) + ";\n" + await readFile("scripts/offline/service-worker.js", "utf8");
    const hash = createHash("sha256");
    let bytes = 0;
    for (const asset of assets) {
      hash.update(asset.url).update(await readFile(asset.file));
      bytes += (await stat(asset.file)).size;
    }
    hash.update(worker);
    hash.update(buildId ?? await readFile(".next/BUILD_ID"));
    const version = hash.digest("hex").slice(0, 20);
    const core = [...assets.map(({ url }) => url), route, ...(legacy ? ["/manifest.webmanifest"] : [])];
    await writeFile("public/" + manifest, JSON.stringify({ version, bytes, core }));
    await writeFile("public/" + script, `// Build ${version}\n${worker}`);
    console.log(`Guía offline: ${core.length} archivos, ${(bytes / 1024 / 1024).toFixed(1)} MB aprox., versión ${version}.`);
    output.push(manifest, script);
  }
  return output;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.env.NEXT_ADAPTER_PATH) {
    // El adaptador ya generó y entregó los archivos antes de que se empaqueten.
    for (const name of ["guia-offline.json", "guia-sw.js"]) await stat(`public/${name}`);
  } else await buildOffline();
}
