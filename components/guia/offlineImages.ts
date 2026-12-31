import { type PokedexId } from "../team-builder/data/gameRegistry";
import { guideGame } from "@/games/context";
import { spritesVariantes } from "./nombresZ";
import { getZSpriteUrl } from "../team-builder/utils/spriteHelpers";
import { normalizeSpriteUrl } from "../shared/spriteUrls";
import { getTrainerSpriteUrl } from "./trainerSprites";
import type { Zone } from "./types";

export async function imagenesGuia(id: PokedexId = "pokemon-z"): Promise<string[]> {
  const {files, guide} = guideGame(id);
  const isZ = guide.profile === "z";
  const [pokemon, items, zones] = await Promise.all([
    files.pokemon, files.items, "/generated/" + (guide.zones ?? "empty-zones.json"),
  ].map(async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("No se pudo leer el catálogo de imágenes.");
    return response.json();
  }));
  const urls: string[] = [
    ...(isZ ? spritesVariantes : []),
    ...pokemon.map((entry: Parameters<typeof getZSpriteUrl>[0]) => isZ ? getZSpriteUrl(entry) : entry.sprite ?? ""),
    ...items.map((entry: { sprite?: string }) => entry.sprite ? normalizeSpriteUrl(entry.sprite) : ""),
    ...(isZ ? zones as Zone[] : []).flatMap((zone) => zone.entrenadores.map((trainer) => getTrainerSpriteUrl(trainer.nombre, zone.zona) ?? "")),
  ];
  return [...new Set(urls.filter((url) => guide.spritePrefix && url?.startsWith(guide.spritePrefix)))];
}
