import type { Slot } from "../team-builder/types";
import type { PokemonZEntry } from "../team-builder/types/pokemonZ";
import { recursoJson } from "./recursoJson";
import { clave } from "./normalizar";
import { tipoEsAApi } from "./tipos";

// Los equipos antiguos conservan una copia de las habilidades y estadísticas.
// Actualizar la vista de combate sin escribir en el equipo ni en las plantillas.
const fichas = recursoJson<Map<string, PokemonZEntry>>("/generated/pokemon_z_completo.json", {
  transformar: (datos: PokemonZEntry[]) => new Map(datos.map(p=>[clave(p.name),p])),
  etiqueta: "fichasCombate",
});

export function useFichaCombate() {
  const {datos} = fichas.useRecurso();
  return (slot: Slot): Slot => {
    if (slot.isFake || !datos) return slot;
    const nombre = clave(slot.name);
    const ficha = datos.get(nombre) ?? datos.get(nombre.replace(/ z$/, ""));
    if (!ficha || ficha.types.map(tipoEsAApi).join(",") !== slot.types.filter(Boolean).join(",")) return slot;
    return {
      ...slot,
      abilities: ficha.abilities ?? slot.abilities,
      hiddenAbility: ficha.hiddenAbility ?? null,
      stats: ficha.stats ?? slot.stats,
    };
  };
}
