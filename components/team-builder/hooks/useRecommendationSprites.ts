import { useEffect, useEffectEvent, useState } from "react";
import { cropFirstFrame } from "@/components/shared/cropFirstFrame";
import type { PokedexId } from "../data/gameRegistry";
import type { useRecommendations } from "./useRecommendations";

export function useRecommendationSprites(
  activePokedex: PokedexId,
  enabled: boolean,
  pokemonRecommendations: ReturnType<typeof useRecommendations>["pokemonRecommendations"],
) {
  // key = id del Pokémon Z (string), value = dataURL del primer frame
  const [zSpritesCache, setZSpritesCache] = useState<Record<string, string>>({});
  // Tamaño natural (px) de cada sprite Z una vez que carga, para escalar dinámicamente
  const [zSpriteNaturalSizes, setZSpriteNaturalSizes] = useState<Record<string, number>>({});
  // Cache de sprites Z con bounding box recortado (sin transparencia vacía alrededor)
  // Generado en el onLoad del <img> a partir de zSpritesCache
  const [zSpritesTrimmed, setZSpritesTrimmed] = useState<Record<string, string>>({});

  // Las imágenes terminan en momentos distintos. Leer la caché no debe
  // reiniciar las descargas restantes cada vez que se completa una.
  const alreadyLoaded = useEffectEvent((key: string) => Boolean(zSpritesCache[key]));
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const priorityEntries = pokemonRecommendations.map(({ candidate }) => candidate);
    if (priorityEntries.length === 0) return;
    Promise.all(priorityEntries.map(async (c) => {
      const key = `${activePokedex}:${c.id}`;
      if (alreadyLoaded(key)) return;
      const url = c.sprite;
      if (!url) return;
      const cropped = await cropFirstFrame(url);
      if (!cancelled) setZSpritesCache((prev) => ({ ...prev, [key]: cropped }));
    }));
    return () => { cancelled = true; };
  }, [activePokedex, enabled, pokemonRecommendations]);

  return {
    zSpritesCache, zSpriteNaturalSizes, zSpritesTrimmed,
    setZSpriteNaturalSizes, setZSpritesTrimmed,
  };
}
