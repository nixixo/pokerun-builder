import { useEffect, useMemo } from "react";
import type { Lang, Move, Slot } from "../types";
import type { MoveZ, PokemonZEntry } from "../types/pokemonZ";
import type { CatalogRules } from "../data/catalogRules";
import type { GameCatalog } from "../data/gameCatalog";
import type { PokedexId } from "../data/gameRegistry";
import { createRequestTracker } from "../utils/requestTracker";
import { EMPTY_MOVE } from "../utils/moveHelpers";
import { useTeamStorage, EMPTY_SLOT } from "./useTeamStorage";
import { useMoveFilter } from "./useMoveFilter";
import { useSlotSearch } from "./useSlotSearch";
import { resolvePokemon } from "../data/pokemonData";
import { catalogMove, fetchStandardMove, findCatalogMove } from "../data/moveData";

type EditorOptions = {
  activePokedex: PokedexId;
  lang: Lang;
  catalog?: GameCatalog;
  catalogRules?: CatalogRules;
  pokemonZData: PokemonZEntry[];
  movesZData: MoveZ[];
  pokemonList: string[];
  moveList: string[];
  moveEsDisplay: Record<string, string>;
  showToast: (message: string) => void;
};

// Todas las escrituras del editor invalidan las consultas pendientes del
// puesto o movimiento afectado antes de modificar el equipo persistido.
export function useTeamEditor({
  activePokedex, lang, catalog, catalogRules, pokemonZData, movesZData,
  pokemonList, moveList, moveEsDisplay, showToast,
}: EditorOptions) {
  const requests = useMemo(() => createRequestTracker(activePokedex), [activePokedex]);
  useEffect(() => () => requests.invalidateAll(), [requests]);
  const {
    team,
    setTeam: setTeamRaw,
    savedTeams,
    saveCurrentTeam: saveCurrentTeamAs,
    loadSavedTeam: loadSavedTeamRaw,
    deleteSavedTeam,
    overwriteSavedTeam,
  } = useTeamStorage(activePokedex);
  const setTeam = (next: Slot[] | ((previous: Slot[]) => Slot[])) => {
    requests.invalidateAll();
    setTeamRaw(next);
  };

  const moveFilter = useMoveFilter(selectMoveSuggestion);
  const { fields, clearPokemon, clearMove, clearDrafts, resetMoveRow, getMoveLearnBadge } = useSlotSearch({
    team, lang, onlyLearnableMoves: moveFilter.onlyLearnableMoves,
    pokemonList, pokemonZData, catalogRules, catalog: Boolean(catalog),
    moveList, moveEsDisplay, movesZData,
  });

  const updateSlot = (idx: number, patch: Partial<Slot>) => {
    if (patch.name !== undefined || patch.isFake !== undefined) requests.invalidateSlot(idx);
    setTeamRaw((t) =>
      t.map((s, i) => {
        if (i !== idx) return s;
        if (patch.name !== undefined && patch.name.trim() === "") {
          return EMPTY_SLOT();
        }
        if (patch.name !== undefined && patch.name !== s.name) {
          return { ...s, activeAbility: null, heldItem: null, ...patch };
        }
        return { ...s, ...patch };
      })
    );
  };

  const updateMove = (slotIdx: number, moveIdx: number, patch: Partial<Move>) => {
    requests.invalidate(`move:${slotIdx}:${moveIdx}`);
    setTeamRaw((t) =>
      t.map((s, i) => {
        if (i !== slotIdx) return s;
        const moves = s.moves.map((m, j) => {
          if (j !== moveIdx) return m;
          // Only reset to EMPTY_MOVE when explicitly clearing the name on a real (non-fake) move
          if (patch.name !== undefined && patch.name.trim() === "" && !m.isFake && patch.isFake === undefined) {
            return EMPTY_MOVE();
          }
          // When toggling isFake off, preserve the name but clear API-derived fields
          if (patch.isFake === false) {
            return { ...m, isFake: false, type: null, category: "Physical" as Move["category"] };
          }
          // When toggling isFake on, just set the flag (keep existing name/type)
          if (patch.isFake === true) {
            return { ...m, isFake: true };
          }
          // Name update from autocomplete: also bring type + category + nameEs from patch
          if (patch.name !== undefined) {
            return {
              ...m,
              name: patch.name,
              type: patch.type ?? m.type ?? null,
              category: patch.category ?? m.category,
              // Preserve nameEs from patch if provided, else keep existing
              nameEs: patch.nameEs !== undefined ? patch.nameEs : m.nameEs,
              // Datos para el tooltip de descripción: si vienen en el patch los
              // tomamos, si no, mantenemos los que ya tenía el movimiento.
              descriptionEs: patch.descriptionEs !== undefined ? patch.descriptionEs : m.descriptionEs,
              descriptionEn: patch.descriptionEn !== undefined ? patch.descriptionEn : m.descriptionEn,
              power: patch.power !== undefined ? patch.power : m.power,
              accuracy: patch.accuracy !== undefined ? patch.accuracy : m.accuracy,
              pp: patch.pp !== undefined ? patch.pp : m.pp,
            };
          }
          // Generic partial update (hiddenPowerType, category, type, etc.)
          return { ...m, ...patch };
        });
        return { ...s, moves };
      })
    );
  };

  // Intercambia dos movimientos dentro del mismo Pokémon (drag & drop simple).
  // También resetea el estado de UI por-movimiento (draft de búsqueda, dropdown
  // abierto, índice seleccionado, etc.) de ese slot para evitar que quede
  // desalineado con su nueva posición.
  const swapMoves = (slotIdx: number, fromMoveIdx: number, toMoveIdx: number) => {
    if (fromMoveIdx === toMoveIdx) return;
    requests.invalidate(`move:${slotIdx}:${fromMoveIdx}`);
    requests.invalidate(`move:${slotIdx}:${toMoveIdx}`);
    setTeamRaw((t) =>
      t.map((s, i) => {
        if (i !== slotIdx) return s;
        const moves = [...s.moves];
        const tmp = moves[fromMoveIdx];
        moves[fromMoveIdx] = moves[toMoveIdx];
        moves[toMoveIdx] = tmp;
        return { ...s, moves };
      })
    );
    resetMoveRow(slotIdx);
  };

  // Fija (o borra, con null) el rol elegido a mano para un Pokémon puntual
  // del equipo, que reemplaza al rol calculado automáticamente por stats en
  // TODOS los cálculos del equipo (resumen de roles, redundancia, rol que
  // le falta al equipo, recomendaciones), no solo en su propia tarjeta.
  const setSlotManualRole = (slotIdx: number, roleEn: string | null) => {
    setTeamRaw((t) => t.map((s, i) => (i === slotIdx ? { ...s, manualRoleEn: roleEn } : s)));
  };

  const swapSlots = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setTeam((t) => {
      const next = [...t];
      const tmp = next[fromIdx];
      next[fromIdx] = next[toIdx];
      next[toIdx] = tmp;
      return next;
    });
  };

  const fetchPokemon = async (name: string, idx: number, prepare?: (entry: Slot) => Slot) => {
    if (!name) return;
    const isCurrent = requests.begin(`pokemon:${idx}`);
    let zEntries = pokemonZData;
    if (catalog) {
      try {
        zEntries = await catalog.pokemon();
        if (!isCurrent()) return;
      } catch {
        if (isCurrent()) showToast(lang === "es" ? "No se pudieron cargar los datos de Pokémon Z. Reintenta la selección." : "Could not load Pokémon Z data. Try selecting again.");
        return;
      }
    }

    try {
      const data = await resolvePokemon(name, zEntries, catalogRules);
      if (!isCurrent()) return;
      if (prepare) {
        const entry = prepare({...EMPTY_SLOT(), ...data});
        clearPokemon(idx);
        resetMoveRow(idx);
        requests.invalidateSlot(idx);
        setTeamRaw(prev=>prev.map((s,i)=>i===idx ? entry : s));
      } else updateSlot(idx, data);
    } catch {
      if (isCurrent()) showToast("Pokémon no encontrado: " + name);
    }
  };

  async function fetchMove(moveName: string, slotIdx: number, moveIdx: number) {
    if (!moveName) return;
    const isCurrent = requests.begin(`move:${slotIdx}:${moveIdx}`);
    // Skip API fetch for fake moves or Hidden Power (no real data needed)
    const isHiddenPower = /hidden.?power|poder.?oculto/i.test(moveName);
    if (isHiddenPower) {
      updateMove(slotIdx, moveIdx, { name: moveName, category: "Special", type: "normal" });
      return;
    }

    // ── Pokémon Z: buscar en el JSON de movimientos ──────────────────────────
    if (catalog) {
      let zMoves: MoveZ[];
      try {
        zMoves = await catalog.moves();
        if (!isCurrent()) return;
      } catch {
        if (isCurrent()) showToast(lang === "es" ? "No se pudieron cargar los movimientos. Reintenta la selección." : "Could not load moves. Try selecting again.");
        return;
      }
      const zMove = findCatalogMove(zMoves, moveName);
      if (zMove) {
        updateMove(slotIdx, moveIdx, catalogMove(zMove));
        return;
      }
      // Si no está en el JSON Z, cae al fetch normal de la API
    }

    // ── Estándar: PokéAPI ────────────────────────────────────────────────────
    try {
      const move = await fetchStandardMove(moveName);
      if (isCurrent()) updateMove(slotIdx, moveIdx, move);
    } catch {
      // ignore, leave type null
    }
  }

  function selectMoveSuggestion(slotIdx: number, moveIdx: number, name: string) {
    clearMove(slotIdx, moveIdx);
    updateMove(slotIdx, moveIdx, { name });
    fetchMove(name, slotIdx, moveIdx);
  }

  const selectPokemonSuggestion = (idx: number, name: string) => {
    clearPokemon(idx);
    // `name` puede venir codificado como "Label#id" (formas/megas Z). Guardamos
    // el label limpio de inmediato para evitar parpadeo; fetchPokemon resuelve
    // la forma exacta por id y confirma el nombre final al terminar.
    const hashIdx = name.lastIndexOf("#");
    const displayLabel = hashIdx >= 0 ? name.slice(0, hashIdx) : name;
    // Limpiamos el sprite y su transform de inmediato: si no lo hacemos, el
    // sprite del Pokémon ANTERIOR se queda visible mientras fetchPokemon (que
    // es async) trae el nuevo, dando la sensación de que "el cambio de imagen
    // se mantiene un poco". Con esto se ve la Pokéball de placeholder en su
    // lugar hasta que el sprite nuevo esté listo.
    updateSlot(idx, { name: displayLabel, isFake: false, sprite: null, spriteTransform: null });
    fetchPokemon(name, idx);
  };

  // When lang changes, fetch missing translations for moves that don't have them yet
  useEffect(() => {
    team.forEach((slot, slotIdx) => {
      slot.moves.forEach((m, moveIdx) => {
        if (!m.name || m.isFake) return;
        if (/hidden.?power|poder.?oculto/i.test(m.name)) return;
        // If switching to ES and no Spanish name stored, or switching to EN and name looks Spanish → re-fetch
        const needsFetch = lang === "es" ? !m.nameEs : false;
        if (needsFetch) {
          fetchMove(m.name, slotIdx, moveIdx);
        }
      });
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const slotSearchValue = {
    ...fields, fetchPokemon, selectPokemonSuggestion, updateMove, fetchMove, selectMoveSuggestion,
  };

  return {
    team, setTeam, updateSlot, swapMoves, swapSlots, setSlotManualRole,
    savedTeams, saveCurrentTeamAs, deleteSavedTeam, overwriteSavedTeam,
    loadSavedTeamRaw, cancelPending: requests.invalidateAll,
    moveFilter, getMoveLearnBadge, slotSearchValue, clearDrafts, fetchPokemon,
  };
}
