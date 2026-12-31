"use client";

import { createContext, useContext } from "react";
import { getGame, type PokedexId } from "@/components/team-builder/data/gameRegistry";
import { recursoJson } from "@/components/shared/recursoJson";

export const GameContext = createContext<PokedexId | null>(null);
export function useGameId() {
  const id = useContext(GameContext);
  if (!id) throw new Error("Falta el juego activo");
  return id;
}

export function guideGame(id: PokedexId) {
  const game = getGame(id);
  if (game.id !== id || game.source !== "catalog" || !game.guide) throw new Error("Guía no disponible");
  return { ...game, guide: game.guide };
}

export function useGuideGame() {
  return guideGame(useGameId());
}

type ResourceKey = "pokemon" | "abilities" | "items" | "evolutions" | "battleMoves" | "usefulItems" | "zones";

// Cada lector conserva su transformación y una caché distinta por URL.
export function gameResource<T>(key: ResourceKey, options?: Parameters<typeof recursoJson<T>>[1]) {
  const resources = new Map<string, ReturnType<typeof recursoJson<T>>>();
  function useRecurso() {
    const { files, guide } = useGuideGame();
    const path = key === "pokemon" || key === "abilities" || key === "items"
      ? files[key] : "/generated/" + (guide[key] ?? "empty-zones.json");
    let reader = resources.get(path);
    if (!reader) {
      reader = recursoJson<T>(path, options);
      resources.set(path, reader);
    }
    return reader.useRecurso();
  }
  return { useRecurso };
}
