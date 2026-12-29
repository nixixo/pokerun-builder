import type { Slot } from "../team-builder/types";

export function opcionesHabilidad(slot: Partial<Slot>): string[] {
  return Array.from(new Set([...(slot.abilities ?? []), slot.hiddenAbility].filter((s): s is string => !!s?.trim())));
}

export function habilidadActiva(slot: Partial<Slot>) {
  const opciones = opcionesHabilidad(slot);
  if (opciones.length === 1) return opciones[0];
  return slot.activeAbility && opciones.includes(slot.activeAbility) ? slot.activeAbility : null;
}
