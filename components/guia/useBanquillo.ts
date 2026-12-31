import { useGuidePreference } from "@/games/useGuidePreference";
import type { Partida } from "./usePartidaGuia";
import { vincular, type Ficha } from "./banquillo";
import type { Slot } from "../team-builder/types";
import { isValidSlot } from "../team-builder/utils/validation";
import { codecJson } from "../shared/preferenciaLocal";
const vacio:Record<string,Slot>={};
const codec=codecJson<Record<string,Slot>>(v=>v && typeof v==="object" ?
  Object.fromEntries(Object.entries(v).filter(([,s])=>isValidSlot(s))) : null);

export function useBanquillo({ historial, nuzlocke: progreso }: Partida, team: Slot[]) {
  const capturas: Ficha[] = progreso.activo
    ? progreso.registro.flatMap(([zona, estado, nombre]) => estado === "capturado" && nombre ? [{ zona, nombre }] : [])
    : historial.map((nombre, indice) => ({ nombre, indice }));
  const [reservas,guardarReservas]=useGuidePreference("guia:reservas:v1",vacio,codec);
  return { fichas: vincular(capturas, team, reservas), reservas, guardarReservas };
}
