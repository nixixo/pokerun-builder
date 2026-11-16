import { claveEspacios } from "@/components/shared/normalizar";
import { construirDisponibilidad } from "./requisitos";
import type { Requisito, Zone } from "./types";

// La guía documenta estos dos comercios como vendedores de piedras evolutivas.
const COMERCIOS_DE_PIEDRAS = new Set(["CIUDAD LUMINALIA OESTE", "CIUDAD FLUXUS"]);
const PIEDRAS_DEL_CATALOGO_Z = [
  "Piedra Agua", "Piedra Fuego", "Piedra Trueno", "Piedra Hoja",
  "Piedra Lunar", "Piedra Solar", "Piedra Alba", "Piedra Día", "Piedra Noche",
];

/** Fuentes documentadas que se pueden alcanzar antes de la zona del combate. */
export function objetosDisponiblesAntesDe(zones: Zone[], limite: number): Set<string> {
  const obtenibles = new Set<string>();
  const habilidades = construirDisponibilidad(zones);
  const cumple = (requisitos?: Requisito[]) => requisitos?.every((r) => {
    const desde = habilidades[r];
    return desde !== undefined && desde < limite;
  }) ?? true;

  const zonasPrevias = zones.slice(0, limite);
  const nombresPrevios = new Set(zonasPrevias.map((zona) => zona.zona));
  for (const zona of zonasPrevias) {
    for (const objeto of zona.objetos) {
      if (objeto.disponibleDesde && !nombresPrevios.has(objeto.disponibleDesde)) continue;
      if (cumple(objeto.requisitos)) {
        obtenibles.add(claveEspacios(objeto.nombre.replace(/\s*\(x\s*\d+\)\s*$/i, "")));
      }
    }
    for (const salvaje of zona.pokemon_salvajes) {
      if (!cumple(salvaje.requisitos)) continue;
      const drop = salvaje.drop.trim().match(/^dropea\s+(.+?)\.?$/i);
      if (!drop) continue;
      for (const nombre of drop[1].split(/,|\s+y\s+/i)) {
        obtenibles.add(claveEspacios(nombre.replace(/^\s*(?:(?:muy\s+)?raramente\s+)?/i, "")));
      }
    }
    if (COMERCIOS_DE_PIEDRAS.has(zona.zona)) {
      for (const piedra of PIEDRAS_DEL_CATALOGO_Z) obtenibles.add(claveEspacios(piedra));
    }
  }
  return obtenibles;
}
