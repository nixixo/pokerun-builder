// Las partidas existentes mantienen sus claves, incluidos los alias para migrar v1.
export function guideKey(id: string, key: string) {
  if (id === "pokemon-z") return key;
  return "game:" + id + ":" + key.replace(/^pokemon-z-guia-/, "guia:");
}
