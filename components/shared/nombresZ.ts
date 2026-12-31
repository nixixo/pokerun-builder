import { claveEspecie } from "./normalizar";
import { FAKEDEX_SPRITES_BASE } from "./spriteUrls";

// El espacio importa: Porygon Z es el 137 y Porygon-Z el 474.
// Algunas capturas de Galar no tienen una entrada aparte en el catálogo.
const variantes = new Map([
  ["farfetchd galar", {base:"Farfetch'd", archivo:"083_1"}],
  ["zigzagoon galar", {base:"Zigzagoon", archivo:"263_1"}],
  ["linoone galar", {base:"Linoone", archivo:"264"}],
]);
export function nombreCatalogoZ(nombre: string) {
  const n = nombre.trim();
  return variantes.get(claveEspecie(n))?.base ?? (/^Mega /i.test(n) ? n : n.replace(/\s+(?:Regional|Z)$/i,""));
}
const url = (archivo:string)=>`${FAKEDEX_SPRITES_BASE}/Battlers/${archivo}.png`;
export function spriteVariante(nombre:string) {
  const v = variantes.get(claveEspecie(nombre));
  return v ? url(v.archivo) : null;
}
export const spritesVariantes = [...variantes.values()].map(v=>url(v.archivo));

export function especieEquipo(nombre: string) {
  return claveEspecie(/ Galar$/i.test(nombre) ? nombre : nombreCatalogoZ(nombre));
}
