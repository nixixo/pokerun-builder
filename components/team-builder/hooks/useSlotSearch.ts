import { useEffect, useState } from "react";
import type { Slot, Lang } from "../types";
import type { PokemonZEntry } from "../types/pokemonZ";
import type { CatalogRules } from "../data/catalogRules";
import { UI } from "../utils/i18n";
import { TEAM_SIZE } from "../utils/constants";
import { pokemonSuggestions, learnableSuggestions, moveSuggestions, type MoveSource } from "../utils/slotSuggestions";

type SearchOptions = MoveSource & {
  team: Slot[];
  lang: Lang;
  onlyLearnableMoves: boolean;
  pokemonList: string[];
  pokemonZData: PokemonZEntry[];
  catalogRules?: CatalogRules;
};

export function useSlotSearch({
  team, lang, onlyLearnableMoves, pokemonList, pokemonZData, catalogRules,
  movesZData, moveList, moveEsDisplay, catalog,
}: SearchOptions) {
  const t = UI[lang];
  const [pokemonSearch, setPokemonSearch] = useState<string[]>(() => Array.from({ length: TEAM_SIZE }, () => ""));
  // Borrador del input de nombre de Pokémon del equipo: mientras el usuario
  // está escribiendo/editando, el texto vive acá (no en slot.name), para que
  // cosas que dependen del nombre YA CONFIRMADO (ej. Z_SLOT_SPRITE_ZOOM_OVERRIDES,
  // el ajuste de sprite de "Mega Delphox Z") no se rompan a mitad de tipeo.
  // null = no está editando (se muestra slot.name tal cual).
  const [pokemonInputDraft, setPokemonInputDraft] = useState<(string | null)[]>(() => Array.from({ length: TEAM_SIZE }, () => null));
  // failedSpriteUrls/markSpriteFailed: ahora viven dentro de TeamGrid.
  const [pokemonResults, setPokemonResults] = useState<string[][]>(() => Array.from({ length: TEAM_SIZE }, () => []));
  const [pokemonOpen, setPokemonOpen] = useState<boolean[]>(() => Array.from({ length: TEAM_SIZE }, () => false));
  const [pokemonSelectedIdx, setPokemonSelectedIdx] = useState<number[]>(() => Array.from({ length: TEAM_SIZE }, () => -1));
  // moveInputDraft: what the user is currently TYPING in each move input (independent of m.name/m.nameEs)
  // null = not editing (show translated name from move data)
  const [moveInputDraft, setMoveInputDraft] = useState<(string | null)[][]>(
    () => Array.from({ length: TEAM_SIZE }, () => Array.from({ length: 4 }, () => null))
  );
  const [moveResults, setMoveResults] = useState<string[][][]>(() => Array.from({ length: TEAM_SIZE }, () => Array.from({ length: 4 }, () => [])));
  const [moveOpen, setMoveOpen] = useState<boolean[][]>(() => Array.from({ length: TEAM_SIZE }, () => Array.from({ length: 4 }, () => false)));
  const [moveSelectedIdx, setMoveSelectedIdx] = useState<number[][]>(() => Array.from({ length: TEAM_SIZE }, () => Array.from({ length: 4 }, () => -1)));

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    pokemonSearch.forEach((query, idx) => {
      const isFake = team[idx]?.isFake;
      if (query.trim().length >= 2 && !isFake) {
        const timer = setTimeout(() => {
          const filtered = pokemonSuggestions(query, pokemonList, pokemonZData, catalogRules);
          setPokemonResults((prev) => prev.map((list, i) => (i === idx ? filtered : list)));
          setPokemonOpen((prev) => prev.map((open, i) => (i === idx ? true : open)));
        }, 300);
        timers.push(timer);
      } else {
        setPokemonResults((prev) => prev.map((list, i) => (i === idx ? [] : list)));
        setPokemonOpen((prev) => prev.map((open, i) => (i === idx ? false : open)));
      }
    });
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [pokemonSearch, pokemonList, team, catalogRules, pokemonZData]);

  useEffect(() => {
    const source = { catalog, movesZData, moveList, moveEsDisplay };
    const timers: ReturnType<typeof setTimeout>[] = [];
    moveInputDraft.forEach((slotDrafts, idx) => {
      // Si el filtro "solo movimientos aprendibles" está activo, restringimos
      // las sugerencias de este slot al learnset real del Pokémon elegido
      // (null = sin learnset conocido todavía → no se filtra, para no dejar
      // el buscador vacío mientras carga o si el slot está vacío).
      const learnableSet =
        onlyLearnableMoves && team[idx]?.learnableMoves
          ? new Set(team[idx]!.learnableMoves as string[])
          : null;

      slotDrafts.forEach((draft, mi) => {
        // Caso especial: si "solo aprendibles" está activo y el campo está
        // vacío (recién enfocado, sin escribir nada todavía), mostramos de
        // una vez la lista completa y ordenada del learnset, sin esperar a
        // que el usuario escriba algo.
        if (draft !== null && draft.trim().length === 0 && learnableSet) {
          const fullList = learnableSuggestions(source, learnableSet, team[idx]?.learnMethods, lang);
          setMoveResults((prev) => prev.map((s, si) => si === idx ? s.map((l, mj) => mj === mi ? fullList : l) : s));
          setMoveOpen((prev) => prev.map((s, si) => si === idx ? s.map((o, mj) => mj === mi ? fullList.length > 0 : o) : s));
          return;
        }
        // Only search when there's an active draft
        if (draft === null || draft.trim().length < 2) {
          setMoveResults((prev) => prev.map((s, si) => si === idx ? s.map((l, mj) => mj === mi ? [] : l) : s));
          setMoveOpen((prev) => prev.map((s, si) => si === idx ? s.map((o, mj) => mj === mi ? false : o) : s));
          return;
        }
        const timer = setTimeout(() => {
          const merged = moveSuggestions(source, draft, learnableSet);
          setMoveResults((prev) => prev.map((s, si) => si === idx ? s.map((l, mj) => mj === mi ? merged : l) : s));
          setMoveOpen((prev) => prev.map((s, si) => si === idx ? s.map((o, mj) => mj === mi ? merged.length > 0 : o) : s));
        }, 250);
        timers.push(timer);
      });
    });
    return () => timers.forEach(clearTimeout);
  }, [moveInputDraft, moveList, moveEsDisplay, catalog, movesZData, onlyLearnableMoves, team, lang]);

  // Dado el nombre mostrado en una sugerencia del buscador de movimientos
  // (slug en inglés en modo estándar, nombre en español en modo Pokémon Z),
  // resuelve la etiqueta a mostrar a la derecha: "Nv. X" (nivel), "MT",
  // "Tutor" o "Huevo". Devuelve null si no se conoce el método.
  const getMoveLearnBadge = (slotIdx: number, name: string): string | null => {
    const slot = team[slotIdx];
    const lm = slot?.learnMethods;
    if (!lm) return null;
    let key = name;
    if (catalog && movesZData.length > 0) {
      const zm = movesZData.find((m) => m.name === name || m.internalName === name);
      if (zm?.internalName) key = zm.internalName;
    }
    const info = lm[key];
    if (!info) return null;
    if (info.type === "level") return info.level ? `${t.moveBadgeLevelPrefix} ${info.level}` : t.moveBadgeLevelPrefix;
    if (info.type === "mt") return t.moveBadgeMt;
    if (info.type === "tutor") return t.moveBadgeTutor;
    if (info.type === "egg") return t.moveBadgeEgg;
    return null;
  };

  function resetMoveRow(slotIdx: number) {
    const resetRow4 = <TVal,>(fill: TVal) => Array.from({ length: 4 }, () => fill);
    setMoveInputDraft((prev) => prev.map((row, i) => (i === slotIdx ? resetRow4(null) : row)));
    setMoveResults((prev) => prev.map((row, i) => (i === slotIdx ? resetRow4([] as string[]) : row)));
    setMoveOpen((prev) => prev.map((row, i) => (i === slotIdx ? resetRow4(false) : row)));
    setMoveSelectedIdx((prev) => prev.map((row, i) => (i === slotIdx ? resetRow4(-1) : row)));
  }

  function clearMove(slotIdx: number, moveIdx: number) {
    setMoveInputDraft((prev) =>
      prev.map((s, si) => si === slotIdx ? s.map((d, mi) => mi === moveIdx ? null : d) : s)
    );
    setMoveResults((prev) =>
      prev.map((s, si) => si === slotIdx ? s.map((l, mi) => mi === moveIdx ? [] : l) : s)
    );
    setMoveOpen((prev) =>
      prev.map((s, si) => si === slotIdx ? s.map((o, mi) => mi === moveIdx ? false : o) : s)
    );
    setMoveSelectedIdx((prev) =>
      prev.map((s, si) => si === slotIdx ? s.map((sel, mi) => mi === moveIdx ? -1 : sel) : s)
    );
  }

  function clearPokemon(idx: number) {
    setPokemonSearch((prev) => prev.map((value, i) => (i === idx ? "" : value)));
    setPokemonInputDraft((prev) => prev.map((value, i) => (i === idx ? null : value)));
    setPokemonResults((prev) => prev.map((list, i) => (i === idx ? [] : list)));
    setPokemonOpen((prev) => prev.map((open, i) => (i === idx ? false : open)));
    setPokemonSelectedIdx((prev) => prev.map((sel, i) => (i === idx ? -1 : sel)));
  }

  function clearDrafts() {
    setPokemonInputDraft(Array.from({ length: TEAM_SIZE }, () => null));
    setPokemonSearch(Array.from({ length: TEAM_SIZE }, () => ""));
  }

  return {
    fields: {
      pokemonInputDraft, setPokemonInputDraft, pokemonSearch, setPokemonSearch,
      pokemonResults, pokemonOpen, setPokemonOpen, pokemonSelectedIdx, setPokemonSelectedIdx,
      moveInputDraft, setMoveInputDraft, moveResults, moveOpen, setMoveOpen,
      moveSelectedIdx, setMoveSelectedIdx,
    },
    clearPokemon, clearMove, clearDrafts, resetMoveRow, getMoveLearnBadge,
  };
}
