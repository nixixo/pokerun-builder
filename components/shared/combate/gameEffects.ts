import type { Slot } from "../../team-builder/types";

// Los nombres públicos y los guardados no cambian. Un juego puede reutilizar
// un efecto del motor con otro nombre o desactivarlo con una cadena vacía.
export type EffectAliases = {
  abilities?: Record<string,string>;
  items?: Record<string,string>;
};

export function mappedEffect(name: string, aliases?: Record<string,string>) {
  return aliases && Object.hasOwn(aliases, name) ? aliases[name] : name;
}

export function battleSlot(slot: Slot, rules?: EffectAliases): Slot {
  if (!rules) return slot;
  const ability = (s: string) => mappedEffect(s, rules.abilities);
  return {
    ...slot,
    abilities: slot.abilities?.map(ability),
    hiddenAbility: slot.hiddenAbility && ability(slot.hiddenAbility),
    activeAbility: slot.activeAbility && ability(slot.activeAbility),
    heldItem: slot.heldItem && mappedEffect(slot.heldItem, rules.items),
  };
}

export function battleMember<T extends { habilidad: string; objeto: string }>(mon: T, rules?: EffectAliases): T {
  if (!rules) return mon;
  return {
    ...mon,
    habilidad: mappedEffect(mon.habilidad, rules.abilities),
    objeto: mappedEffect(mon.objeto, rules.items),
  };
}
