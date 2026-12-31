import { nombreCatalogoZ, spriteVariante } from "./nombresZ";
import { almacenLocal } from "@/components/shared/almacenLocal";
import { claveEspecie } from "@/components/shared/normalizar";
import { getGameCatalog } from "@/components/team-builder/data/gameCatalog";
import { type PokedexId, getGame } from "@/components/team-builder/data/gameRegistry";
import { defaultCatalogRules } from "@/components/team-builder/data/catalogRules";
import { EMPTY_SLOT } from "@/components/team-builder/hooks/useTeamStorage";
import { catalogSlotData } from "@/components/team-builder/utils/catalogSlotData";
import { normalizeTypeToApi } from "@/components/team-builder/utils/stringNormalization";
import { normalizarEquipo } from "@/components/team-builder/utils/validation";
import { POKEDEX_KEY, STORAGE_KEY, TEAM_SIZE } from "@/components/team-builder/utils/constants";
import type { WildPokemon } from "./types";

export async function datosParaGuia(pokemon: Pick<WildPokemon,"nombre"> & Partial<Pick<WildPokemon,"spriteBase">>, id: PokedexId = "pokemon-z") {
  const game = getGame(id);
  const catalogo = getGameCatalog(id);
  const rules = game.source === "catalog" && game.rules || defaultCatalogRules;
  if (!catalogo) throw new Error("No se encontró el catálogo.");
  const entradas = await catalogo.pokemon();
  const nombre = claveEspecie(game.guide?.profile === "z" ? nombreCatalogoZ(pokemon.nombre) : pokemon.nombre);
  const entrada = entradas.find((entry) => claveEspecie(rules.displayName(entry)) === nombre)
    ?? entradas.find((entry) => claveEspecie(entry.name) === nombre)
    ?? entradas.find((entry) => pokemon.spriteBase && claveEspecie(entry.name) === claveEspecie(pokemon.spriteBase));
  if (!entrada) throw new Error("No se pudo identificar este Pokémon en el catálogo.");
  const datos = await catalogSlotData(entrada, rules);
  const sprite = game.guide?.profile === "z" && spriteVariante(pokemon.nombre);
  return sprite ? {...datos, name:pokemon.nombre, sprite} : datos;
}

export async function capturarParaBuilder(pokemon: WildPokemon, id: PokedexId = "pokemon-z"): Promise<"agregado" | "lleno"> {
  const datos = await datosParaGuia(pokemon, id);
  function guardar(): "agregado" | "lleno" {
    const clave = `${STORAGE_KEY}-${id}`;
    const crudo = almacenLocal.leer(clave);
    let equipo = Array.from({ length: TEAM_SIZE }, EMPTY_SLOT);
    if (crudo !== null) {
      try {
        const guardado = normalizarEquipo(JSON.parse(crudo));
        if (!guardado) throw new Error();
        equipo = guardado;
      } catch {
        throw new Error("Revisa el equipo guardado en el Builder antes de añadir esta captura.");
      }
    }
    const hueco = equipo.findIndex((slot) => !slot.name.trim());
    if (hueco < 0) return "lleno";
    equipo[hueco] = {
      ...EMPTY_SLOT(), ...datos,
      ...(pokemon.tipos?.length ? { name: pokemon.nombre, types: pokemon.tipos.map(normalizeTypeToApi).slice(0, 2) } : {}),
    };
    almacenLocal.escribir(clave, JSON.stringify(equipo));
    almacenLocal.escribir(POKEDEX_KEY, id);
    return "agregado";
  }
  return typeof navigator !== "undefined" && navigator.locks
    ? navigator.locks.request(`${STORAGE_KEY}-${id}`, guardar)
    : guardar();
}
