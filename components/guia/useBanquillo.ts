import { useGuidePreference } from "@/games/useGuidePreference";
import { fichasCapturadas } from "../shared/registroCapturas";
import type { Partida } from "./usePartidaGuia";
import { vincular } from "./banquillo";
import type { Slot } from "../team-builder/types";
import { sinReservas, codecReservas } from "../shared/reservas";

export function useBanquillo({ historial, nuzlocke: progreso }: Partida, team: Slot[]) {
  const capturas = fichasCapturadas(historial, progreso.activo, progreso.registro);
  const [reservas,guardarReservas]=useGuidePreference("guia:reservas:v1",sinReservas,codecReservas);
  return { fichas: vincular(capturas, team, reservas), reservas, guardarReservas };
}
