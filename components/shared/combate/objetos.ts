import { useMemo } from "react";
import { recursoJson } from "../recursoJson";

export type ItemEntry = {
  id: number;
  internalName: string;
  name: string;
  pocket: number;
  description?: string;
  sprite: string;
};

export const Objetos = recursoJson<ItemEntry[]>("/generated/items_pokemon_z.json", {
  etiqueta: "useItemSprites/objetos",
});

// Ids de los objetos que sirven de verdad en combate. Lista curada a mano
// (data-src/items_combat_useful.json): deja fuera bayas, curativos y balls,
// que son la mitad de lo que hay en el suelo y no cambian ningún combate.
export const UtilesEnCombate = recursoJson<Record<string, boolean>>(
  "/generated/items_combat_useful.json",
  { etiqueta: "useItemSprites/combate" }
);

export function useObjetosEquipables() {
  const { datos: items } = Objetos.useRecurso();
  const { datos: utiles } = UtilesEnCombate.useRecurso();
  return useMemo(() => items?.filter(it => utiles?.[it.id] || it.pocket === 5 || it.internalName === "AIRBALLOON" ||
    /megaevolucionar|portador|al llevarlo|equipado/i.test(it.description ?? ""))
    .sort((a,b) => a.name.localeCompare(b.name, "es")) ?? [], [items, utiles]);
}
