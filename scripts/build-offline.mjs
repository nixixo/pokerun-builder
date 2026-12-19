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
const assets = [
  ...clientAssets,
  ...(await files("public/generated")).map((file) => ({ file, url: `/${file.replaceAll("\\", "/").replace(/^public\//, "")}` })),
  ...["logo.png", "mapa.png"].map((name) => ({ file: `public/${name}`, url: `/${name}` })),
];
const hash = createHash("sha256");
let bytes = 0;
for (const asset of assets) {
  hash.update(asset.url).update(await readFile(asset.file));
  bytes += (await stat(asset.file)).size;
}
const worker = await readFile("scripts/offline/service-worker.js", "utf8");
hash.update(worker);
hash.update(buildId ?? await readFile(".next/BUILD_ID"));
const version = hash.digest("hex").slice(0, 20);
const core = [...assets.map(({ url }) => url), "/guia", "/manifest.webmanifest"];
await writeFile("public/guia-offline.json", JSON.stringify({ version, bytes, core }));
await writeFile("public/guia-sw.js", `// Build ${version}\n${worker}`);
console.log(`Guía offline: ${core.length} archivos, ${(bytes / 1024 / 1024).toFixed(1)} MB aprox., versión ${version}.`);
return ["guia-offline.json", "guia-sw.js"];
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.env.NEXT_ADAPTER_PATH) {
    // El adaptador ya generó y entregó los archivos antes de que se empaqueten.
    for (const name of ["guia-offline.json", "guia-sw.js"]) await stat(`public/${name}`);
  } else await buildOffline();
}
