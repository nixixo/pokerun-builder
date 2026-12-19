import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { buildOffline } from "../build-offline.mjs";

// Conserva el adaptador del proveedor y añade el paquete antes de su empaquetado.
// La API de Next entrega los pathname correctos, incluidos los assets immutable.
const require = createRequire(import.meta.url);
const providerModule = await import(pathToFileURL(require.resolve(process.env.NEXT_ADAPTER_PATH)).href);
const provider = providerModule.default ?? providerModule;

const adapter = {
  name: `PokéRun offline + ${provider.name}`,
  modifyConfig: (config, context) => provider.modifyConfig?.(config, context) ?? config,
  async onBuildComplete(context) {
    const names = await buildOffline({ staticFiles: context.outputs.staticFiles, buildId: context.buildId });
    for (const name of names) context.outputs.staticFiles.push({
      type: "STATIC_FILE", id: `pokerun/${name}`, pathname: `/${name}`,
      filePath: path.join(context.projectDir, "public", name), immutableHash: undefined,
    });
    await provider.onBuildComplete(context);
  },
};
export default adapter;
