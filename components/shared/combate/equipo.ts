import type { Move, Slot } from "@/components/team-builder/types";
import { habilidadActiva } from "../equipamiento";
import { conversion, canon } from "./efectos";
import { ALL_TYPES, type PokeType } from "./typeChart";
import { resolverDefensa } from "./defensa";

export function tipos(s: Slot) {
  return s.types.filter((t): t is PokeType => ALL_TYPES.includes(t as PokeType));
}

export function defensa(s: Slot, tipo: PokeType, inverso = false, atacante = "") {
  return resolverDefensa(tipo, {
    tipos: tipos(s), habilidad: habilidadActiva(s), objeto: s.heldItem,
  }, { inverso, atacante }).recibido;
}

export function tipoOfensivo(s:Slot,t:PokeType){
  return t==="normal" ? conversion[canon(habilidadActiva(s) ?? "")] ?? t : t;
}


export function tipoMovimientoEquipo(slot: Slot, movimiento: Move): PokeType | null {
  const oculto = /hidden.?power|poder.?oculto/i.test(movimiento.name);
  const tipo = (oculto ? movimiento.hiddenPowerType : movimiento.type)?.trim().toLowerCase() as PokeType;
  return ALL_TYPES.includes(tipo) ? tipoOfensivo(slot, tipo) : null;
}
