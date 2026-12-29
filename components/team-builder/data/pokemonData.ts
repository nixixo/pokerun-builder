import type { BaseStats, Slot } from "../types";
import type { PokeApiPokemon } from "../types/pokeapi";
import type { PokemonZEntry } from "../types/pokemonZ";
import type { CatalogRules } from "./catalogRules";
import { buildLearnMethodsFromApi } from "../utils/moveHelpers";
import { formatForAPI, formatForDisplay } from "../utils/typeHelpers";
import { catalogSlotData } from "../utils/catalogSlotData";

function standardFormName(slug: string) {
  const isMega = /-mega(-x|-y)?$/.test(slug);
  const baseSlug = isMega ? slug.replace(/-mega(-x|-y)?$/, "") : slug;
  const xyMatch = slug.match(/-mega-(x|y)$/);
  const megaSuffix = xyMatch ? ` ${xyMatch[1].toUpperCase()}` : "";
  return isMega ? `Mega ${formatForDisplay(baseSlug)}${megaSuffix}` : formatForDisplay(baseSlug);
}

export function standardSlotData(data: PokeApiPokemon, formSlug?: string): Partial<Slot> {
  const types = data.types.map((t) => t.type.name);
  const sprite = data.sprites.front_default || data.sprites.other?.["official-artwork"]?.front_default || null;
  const stats: BaseStats = {
    HP: data.stats.find((s) => s.stat.name === "hp")?.base_stat ?? 0,
    ATK: data.stats.find((s) => s.stat.name === "attack")?.base_stat ?? 0,
    DEF: data.stats.find((s) => s.stat.name === "defense")?.base_stat ?? 0,
    "SP.ATK": data.stats.find((s) => s.stat.name === "special-attack")?.base_stat ?? 0,
    "SP.DEF": data.stats.find((s) => s.stat.name === "special-defense")?.base_stat ?? 0,
    SPE: data.stats.find((s) => s.stat.name === "speed")?.base_stat ?? 0,
  };
  const learnableMoves: string[] = Array.isArray(data.moves)
    ? Array.from(new Set(data.moves.map((mv) => mv?.move?.name).filter(Boolean)))
    : [];
  const learnMethods = buildLearnMethodsFromApi(data.moves);
  return {
    name: formSlug ? standardFormName(formSlug) : formatForDisplay(data.name),
    types, sprite, stats, learnableMoves, learnMethods, abilities: null, hiddenAbility: null,
  };
}

async function fromApi(slug: string, selectedForm = false) {
  const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${slug}`);
  if (!response.ok) throw new Error("Pokémon no encontrado");
  return standardSlotData(await response.json(), selectedForm ? slug : undefined);
}

// Las sugerencias codifican la especie local por ID y la forma oficial por slug.
// Los equipos antiguos pueden contener solo el nombre visible.
export async function resolvePokemon(
  name: string, entries: PokemonZEntry[], rules?: CatalogRules,
): Promise<Partial<Slot>> {
  if (!rules || !entries.length) return fromApi(formatForAPI(name));
  const hashIdx = name.lastIndexOf("#");
  const encoded = hashIdx >= 0 ? name.slice(hashIdx + 1) : "";
  const needle = (hashIdx >= 0 ? name.slice(0, hashIdx) : name).toLowerCase().trim();
  if (encoded.startsWith("std:")) return fromApi(encoded.slice(4), true);
  const encodedId = encoded.startsWith("z:") ? parseInt(encoded.slice(2), 10) : NaN;
  const byId = Number.isNaN(encodedId) ? undefined : entries.find(p => Number(p.id) === encodedId);
  const entry = byId ?? entries.find(p =>
    p.name?.toLowerCase() === needle ||
    p.internalName?.toLowerCase() === needle ||
    formatForDisplay(p.name ?? "").toLowerCase() === needle ||
    rules.displayName(p).toLowerCase() === needle
  );
  return entry ? catalogSlotData(entry, rules) : fromApi(formatForAPI(name));
}
