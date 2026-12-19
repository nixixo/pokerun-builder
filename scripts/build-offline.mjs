import { readdir, readFile, writeFile, stat, mkdir, copyFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory() ? files(path.join(dir, entry.name)) : path.join(dir, entry.name)))).flat();
}

// Incluye los chunks diferidos: mapa, búsquedas y paneles deben abrirse aunque
// nunca se hayan visitado antes de desconectar el teléfono.
// Vercel publica sus archivos con rutas immutable y puede conservar chunks de
// builds anteriores en .next/static. Indiza la salida que realmente se sirve.
const staticDirectory = process.env.VERCEL === "1" ? ".vercel/output/static/_next/static" : ".next/static";
const assets = [
  ...(await files(staticDirectory)).filter((f) => /\.(js|css|woff2?)$/.test(f)).map((file) => ({ file, url: `/_next/static/${path.relative(staticDirectory, file).replaceAll("\\", "/")}` })),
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
// El adaptador de Vercel mueve las páginas de .next/server antes de postbuild.
// Usa la identidad del build sin depender de su ubicación final en el proveedor.
const buildId = await readFile(".next/BUILD_ID").catch((error) => {
  if (error.code !== "ENOENT") throw error;
  return process.env.VERCEL_URL ?? new Date().toISOString();
});
hash.update(buildId);
const version = hash.digest("hex").slice(0, 20);
const core = [...assets.map(({ url }) => url), "/guia", "/manifest.webmanifest"];
await writeFile("public/guia-offline.json", JSON.stringify({ version, bytes, core }));
await writeFile("public/guia-sw.js", `// Build ${version}\n${worker}`);
if (process.env.VERCEL === "1") {
  // onBuildComplete ya copió public/: añade los dos archivos que genera postbuild.
  await mkdir(".vercel/output/static", { recursive: true });
  for (const name of ["guia-offline.json", "guia-sw.js"]) await copyFile(`public/${name}`, `.vercel/output/static/${name}`);
}
console.log(`Guía offline: ${core.length} archivos, ${(bytes / 1024 / 1024).toFixed(1)} MB aprox., versión ${version}.`);
