import { useMemo } from "react";
import { codecBooleano, usePreferenciaLocal } from "@/components/shared/preferenciaLocal";
import { especieEquipo } from "@/components/shared/nombresZ";
import { unificarPirineos, codecRegistro, fichasCapturadas, historialCodec, REGISTRO_VACIO, vacio } from "@/components/shared/registroCapturas";
import { guideKey } from "@/games/storage";
import type { Slot, AvailablePokemon } from "../types";

export function useRecommendationBox(id: string, team: Slot[], candidates: AvailablePokemon[]) {
  const [enabled, setEnabled] = usePreferenciaLocal("pokerun-builder-rec-box-z", false, codecBooleano);
  const [history] = usePreferenciaLocal(guideKey(id,"guia:capturas:v1"), vacio, historialCodec);
  const [active] = usePreferenciaLocal(guideKey(id,"guia:nuzlocke:activo:v1"), false, codecBooleano);
  const [records] = usePreferenciaLocal(guideKey(id,"guia:nuzlocke:capturas:v1"), REGISTRO_VACIO, codecRegistro);
  const available = id === "pokemon-z";
  const box = useMemo(() => {
    if (!available) return [];
    const owned = new Set(fichasCapturadas(history,active,unificarPirineos(records)).map(f=>especieEquipo(f.nombre)));
    for (const s of team) owned.delete(especieEquipo(s.name));
    return candidates.filter(c=>owned.has(especieEquipo(c.name)));
  }, [available, history, active, records, team, candidates]);
  return { available, enabled: available && enabled, setEnabled, box };
}
