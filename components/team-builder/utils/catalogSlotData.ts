import type { BaseStats, Slot } from "../types";
import type { PokemonZEntry } from "../types/pokemonZ";
import type { CatalogRules } from "../data/catalogRules";
import { normalizeTypeToApi } from "./stringNormalization";
import { cropFirstFrame } from "@/components/shared/cropFirstFrame";

/** Datos de una selección de catálogo, compartidos por el Builder y la Guía. */
export async function catalogSlotData(entry: PokemonZEntry, rules: CatalogRules): Promise<Partial<Slot>> {
  // Tipos del JSON vienen en español → convertir a slugs de API
  const types = (entry.types as string[])
    .map((t) => normalizeTypeToApi(t))
    .filter(Boolean)
    .slice(0, 2);
  const stats: BaseStats = entry.stats ?? null;
  // Corregir URL: usar id con padding de 3 dígitos (001.png en vez de 1.png),
  // salvo las 8 entradas Mega Z (id 90001-90008), cuyo sprite real tiene un
  // sufijo "_N" distinto del dexId base (ver Z_MEGA_SPRITE_SUFFIX).
  const rawSprite = rules.spriteUrl(entry);
  // Recortar primer frame del spritesheet
  const sprite = rawSprite ? await cropFirstFrame(rawSprite) : null;
  // Nombre final centralizado en getZDisplayName: Z_FORM_SPECIES lleva
  // sufijo " Z", Z_MEGA_ONLY_SPECIES no, Megas llevan "Mega X Z", y
  // Raichu base se muestra como "Raichu Alola" (ver definición arriba).
  const displayName = rules.displayName(entry);
  const abilities: string[] | null = Array.isArray(entry.abilities) && entry.abilities.length > 0 ? entry.abilities : null;
  const hiddenAbility: string | null = entry.hiddenAbility ?? null;
  // Learnset real: movimientos por nivel + tutor + huevo, como
  // internalNames (ej. "THUNDERBOLT"), para poder filtrar el
  // autocompletado contra movesZData (que también trae internalName).
  const learnableMoves: string[] = Array.from(new Set([
    ...(Array.isArray(entry.moves) ? entry.moves.map((mv) => mv?.move).filter(Boolean) : []),
    ...(Array.isArray(entry.tutorMoves) ? entry.tutorMoves : []),
    ...(Array.isArray(entry.eggMoves) ? entry.eggMoves : []),
    ...(Array.isArray(entry.tmMoves) ? entry.tmMoves : []),
  ]));
  const learnMethods: Record<string, { type: "level" | "mt" | "tutor" | "egg"; level?: number }> = {};
  if (Array.isArray(entry.moves)) {
    entry.moves.forEach((mv) => {
      const mname = mv?.move;
      if (!mname) return;
      // El JSON escribe siempre `level` (comprobado sobre los 1225
      // registros). Aquí había además un `?? mv?.lvl` que no se evaluaba
      // nunca; se va, junto con el `any` que lo dejaba pasar.
      const rawLevel: unknown = mv?.level;
      const lvl = typeof rawLevel === "number" ? rawLevel : (typeof rawLevel === "string" ? parseInt(rawLevel, 10) : undefined);
      learnMethods[mname] = { type: "level", level: Number.isFinite(lvl) ? lvl : undefined };
    });
  }
  // Movimientos por MT: vienen en el arreglo "tmMoves" del JSON.
  (entry.tmMoves ?? []).forEach?.((mname: string) => {
    if (mname && !learnMethods[mname]) learnMethods[mname] = { type: "mt" };
  });
  (entry.tutorMoves ?? []).forEach?.((mname: string) => {
    if (mname && !learnMethods[mname]) learnMethods[mname] = { type: "tutor" };
  });
  (entry.eggMoves ?? []).forEach?.((mname: string) => {
    if (mname && !learnMethods[mname]) learnMethods[mname] = { type: "egg" };
  });

  return { name: displayName, types, sprite, stats, abilities, hiddenAbility, learnableMoves, learnMethods };
}
