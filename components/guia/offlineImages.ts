import { spritesVariantes } from "./nombresZ";
import { getZSpriteUrl } from "../team-builder/utils/spriteHelpers";
import { normalizeSpriteUrl } from "../shared/spriteUrls";
import { getTrainerSpriteUrl } from "./trainerSprites";
import type { Zone } from "./types";

export async function imagenesGuia(): Promise<string[]> {
  const [pokemon, items, zones] = await Promise.all([
    "/generated/pokemon_z_completo.json", "/generated/items_pokemon_z.json", "/generated/pokemon_z_guia.json",
  ].map(async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("No se pudo leer el catálogo de imágenes.");
    return response.json();
  }));
  const urls: string[] = [
    ...spritesVariantes,
    ...pokemon.map((entry: Parameters<typeof getZSpriteUrl>[0]) => getZSpriteUrl(entry)),
    ...items.map((entry: { sprite?: string }) => entry.sprite ? normalizeSpriteUrl(entry.sprite) : ""),
    ...(zones as Zone[]).flatMap((zone) => zone.entrenadores.map((trainer) => getTrainerSpriteUrl(trainer.nombre, zone.zona) ?? "")),
  ];
  return [...new Set(urls.filter((url) => url.startsWith("https://assets.fakedex.es/fakedex/z/sprites/")))];
}
