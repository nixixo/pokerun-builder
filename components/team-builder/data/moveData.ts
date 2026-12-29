import type { Move } from "../types";
import type { MoveZ } from "../types/pokemonZ";
import type { PokeApiMove } from "../types/pokeapi";
import { formatForAPI, formatForDisplay } from "../utils/typeHelpers";

export function catalogMove(m: MoveZ): Move {
  return {
    name: m.name, nameEs: m.name,
    type: m.type ?? null,
    category: m.category === "Special" || m.category === "Status" ? m.category : "Physical",
    descriptionEs: m.descriptionEs ?? null, descriptionEn: m.descriptionEn ?? null,
    power: m.power ?? null, accuracy: m.accuracy ?? null, pp: m.pp ?? null,
  };
}

export function findCatalogMove(zMoves: MoveZ[], moveName: string) {
  const needle = moveName.toLowerCase().trim();
  return zMoves.find(
    (m) =>
      m.internalName?.toLowerCase() === needle ||
      m.name?.toLowerCase() === needle ||
      // también buscar por slug estilo API (guiones → sin espacios)
      m.internalName?.toLowerCase().replace(/_/g, "") === needle.replace(/[-\s]/g, "")
  );
}

export async function fetchStandardMove(moveName: string): Promise<Move> {
  const apiName = formatForAPI(moveName);
  const r = await fetch(`https://pokeapi.co/api/v2/move/${apiName}`);
  if (!r.ok) throw new Error("move not found");
  const data = (await r.json()) as PokeApiMove;
  const mType = data.type.name;
  const category = data.damage_class?.name?.toLowerCase() === "status" ? "Status" : data.damage_class?.name?.toLowerCase() === "special" ? "Special" : "Physical";
  // Try to get Spanish name, fallback to formatted English
  const esName = data.names?.find((n) => n.language.name === "es")?.name ?? null;
  const enName = formatForDisplay(data.name);
  // Descripción ("flavor text"): tomamos la entrada más reciente disponible
  // para cada idioma (el array trae una por versión de juego).
  const flavorEntries: NonNullable<PokeApiMove["flavor_text_entries"]> =
    Array.isArray(data.flavor_text_entries) ? data.flavor_text_entries : [];
  const cleanFlavor = (txt: string) => txt.replace(/[\n\f\r]+/g, " ").replace(/\s+/g, " ").trim();
  const descEs = [...flavorEntries].reverse().find((f) => f.language?.name === "es")?.flavor_text;
  const descEn = [...flavorEntries].reverse().find((f) => f.language?.name === "en")?.flavor_text;
  return {
    type: mType,
    category,
    name: enName,
    nameEs: esName ?? enName,
    descriptionEs: descEs ? cleanFlavor(descEs) : null,
    descriptionEn: descEn ? cleanFlavor(descEn) : null,
    power: typeof data.power === "number" ? data.power : null,
    accuracy: typeof data.accuracy === "number" ? data.accuracy : null,
    pp: typeof data.pp === "number" ? data.pp : null,
  };
}
