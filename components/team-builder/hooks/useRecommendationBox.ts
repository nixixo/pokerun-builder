import { useMemo } from "react";
import { codecBooleano, usePreferenciaLocal } from "@/components/shared/preferenciaLocal";
import { especieEquipo, vincular, intercambiar, reservaDe } from "@/components/shared/banquillo";
import { sinReservas, codecReservas } from "@/components/shared/reservas";
import { unificarPirineos, codecRegistro, fichasCapturadas, historialCodec, REGISTRO_VACIO, vacio } from "@/components/shared/registroCapturas";
import { guideKey } from "@/games/storage";
import type { Slot, AvailablePokemon } from "../types";

export function useRecommendationBox(id: string, team: Slot[], candidates: AvailablePokemon[]) {
  const [enabled, setEnabled] = usePreferenciaLocal("pokerun-builder-rec-box-z", false, codecBooleano);
  const [history, saveHistory] = usePreferenciaLocal(guideKey(id,"guia:capturas:v1"), vacio, historialCodec);
  const [active] = usePreferenciaLocal(guideKey(id,"guia:nuzlocke:activo:v1"), false, codecBooleano);
  const [records, saveRecords] = usePreferenciaLocal(guideKey(id,"guia:nuzlocke:capturas:v1"), REGISTRO_VACIO, codecRegistro);
  const [reserves, saveReserves] = usePreferenciaLocal(guideKey(id,"guia:reservas:v1"), sinReservas, codecReservas);
  const available = id === "pokemon-z";
  const box = useMemo(() => {
    if (!available) return [];
    const owned = new Set(fichasCapturadas(history,active,unificarPirineos(records)).map(f=>especieEquipo(f.nombre)));
    for (const s of team) owned.delete(especieEquipo(s.name));
    return candidates.filter(c=>owned.has(especieEquipo(c.name)));
  }, [available, history, active, records, team, candidates]);
  function exchange(index:number, entry:Slot): Slot {
    if (!available) return entry;
    const recordsZ = unificarPirineos(records);
    const members = vincular(fichasCapturadas(history,active,recordsZ),team,reserves);
    const f = members.find(m=>m.puesto===undefined && especieEquipo(m.nombre)===especieEquipo(entry.name));
    if (!f) return entry;
    const result = intercambiar(team, members, reserves,
      [{f, puesto:index, entrada:reservaDe(f,reserves) ?? entry}], history.length, active);
    saveReserves(result.copia);
    if (result.altas.length) saveHistory([...history,...result.altas]);
    if (result.manuales.length) saveRecords([...recordsZ,...result.manuales.map(({zona,nombre})=>
      [zona,"capturado",nombre] as [string,"capturado",string])]);
    return result.nuevo[index];
  }
  return { available, enabled: available && enabled, setEnabled, box, exchange };
}
