import { useGuideGame } from "@/games/context";
import { battleSlot } from "@/components/shared/combate/gameEffects";
import { useMemo } from "react";
import { useActiveTeam } from "@/components/team-builder/hooks/useTeamStorage";
import type { BaseStats, Move, Slot } from "@/components/team-builder/types";
import { habilidadActiva } from "@/components/shared/equipamiento";
import { tipoMovimientoEquipo, tipos } from "@/components/shared/combate/equipo";
import type { PokeType } from "@/components/shared/combate/typeChart";

export type MovimientoEquipo = {
  nombre: string;
  /** Tipo en slug de API, o null si el movimiento no tiene tipo resuelto. */
  tipo: PokeType | null;
  categoria: Move["category"];
};

export type MiembroEquipo = {
  /** Ranura 0-5 en el Builder. Sirve de identidad estable dentro del equipo. */
  indice: number;
  habilidad?: string | null;
  objeto?: string | null;
  nombre: string;
  /** Ya filtrados: el Slot guarda siempre dos y el segundo suele ser "". */
  tipos: PokeType[];
  stats: BaseStats | null;
  movimientos: MovimientoEquipo[];
  sprite: string | null;
  /** Fakemon del Builder: puede no tener stats ni tipos coherentes. */
  esFake: boolean;
};

function movimientosDeSlot(slot: Slot): MovimientoEquipo[] {
  return slot.moves
    .filter((m) => m.name.trim() !== "")
    .map((m) => ({
      nombre: m.nameEs || m.name,
      // Poder Oculto guarda su tipo en `hiddenPowerType`, no en `type`: es el
      // único movimiento cuyo tipo se elige por Pokémon, y en el Builder se
      // configura aparte.
      tipo: tipoMovimientoEquipo(slot, m),
      categoria: m.category,
    }));
}

// El mismo equipo validado que usan la guía, el simulador y el builder.
export function useEquipoBuilder() {
  const { id: gameId, guide: {effects} } = useGuideGame();
  const [team] = useActiveTeam(gameId);
  const miembros = useMemo(() => team.flatMap((raw, indice): MiembroEquipo[] => {
    const slot = battleSlot(raw, effects);
    const tiposValidos = tipos(slot);
    if (!slot.name.trim() || !tiposValidos.length) return [];
    return [{
      indice, nombre: slot.name, tipos: tiposValidos,
      habilidad: habilidadActiva(slot), objeto: slot.heldItem,
      stats: slot.stats ?? null, movimientos: movimientosDeSlot(slot),
      sprite: slot.sprite ?? null, esFake: slot.isFake,
    }];
  }), [team, effects]);
  return { miembros };
}
