import { readdir, readFile, writeFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory() ? files(path.join(dir, entry.name)) : path.join(dir, entry.name)))).flat();
}

// Incluye los chunks diferidos: mapa, búsquedas y paneles deben abrirse aunque
// nunca se hayan visitado antes de desconectar el teléfono.
const assets = [
  ...(await files(".next/static")).filter((f) => /\.(js|css|woff2?)$/.test(f)).map((file) => ({ file, url: `/_next/static/${path.relative(".next/static", file).replaceAll("\\", "/")}` })),
  ...(await files("public/generated")).map((file) => ({ file, url: `/${file.replaceAll("\\", "/").replace(/^public\//, "")}` })),
  ...["logo.png", "mapa.png"].map((name) => ({ file: `public/${name}`, url: `/${name}` })),
  { file: ".next/server/app/guia.html", url: "/guia" },
  { file: ".next/server/app/manifest.webmanifest.body", url: "/manifest.webmanifest" },
];
const hash = createHash("sha256");
let bytes = 0;
for (const asset of assets) {
  hash.update(asset.url).update(await readFile(asset.file));
  bytes += (await stat(asset.file)).size;
}
const worker = await readFile("scripts/offline/service-worker.js", "utf8");
hash.update(worker);
const version = hash.digest("hex").slice(0, 20);
await writeFile("public/guia-offline.json", JSON.stringify({ version, bytes, core: assets.map(({ url }) => url) }));
await writeFile("public/guia-sw.js", `// Build ${version}\n${worker}`);
console.log(`Guía offline: ${assets.length} archivos, ${(bytes / 1024 / 1024).toFixed(1)} MB, versión ${version}.`);
