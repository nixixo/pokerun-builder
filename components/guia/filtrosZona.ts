import type { Zone } from "./types";

export type CollectionFilterKey = "paginas" | "mts" | "nidos" | "habitantes";
export type PorMarcar = CollectionFilterKey | "guardados" | "captura";

/**
 * Entradas que no tienen NADA que enseñar: abrirlas deja el panel en blanco con
 * el nombre y poco más. Son tres — "Listado de Habitantes de Acrílico", que es
 * un apéndice cuyo contenido ya está repartido en el campo `habitante_acrilico`
 * de cada zona, y los dos "COMIENZO DEL ... ACTO", que la extracción del .docx
 * dejó como ubicaciones vacías.
 *
 * Se ocultan de la lista para conservar la secuencia editorial de la guía.
 * El progreso usa IDs estables, independientes de esa secuencia.
 *
 * Ojo, no es lo mismo que `tieneContenidoDeSitio` de lugares.ts: allí las notas
 * NO cuentan (una entrada de solo notas es un paso de guion, y en Historia sí
 * pinta algo), aquí sí.
 */
export function sinNadaQueMostrar(z: Zone): boolean {
  // Arcos y actos se quedan: están vacíos a propósito, marcan capítulo.
  if (z.arco || z.separador) return false;
  return (
    z.pokemon_salvajes.length === 0 &&
    z.objetos.length === 0 &&
    z.mts.length === 0 &&
    z.entrenadores.length === 0 &&
    z.intercambios.length === 0 &&
    (z.conversiones?.length ?? 0) === 0 &&
    (z.inicial_rival?.length ?? 0) === 0 &&
    z.notas_generales.length === 0 &&
    !z.pagina_alquimia?.presente &&
    !z.nido_alfa &&
    !z.habitante_acrilico &&
    !z.regalo_pokemon?.presente
  );
}

export function zoneMatchesFilter(z: Zone, key: CollectionFilterKey): boolean {
  switch (key) {
    case "paginas":
      return !!z.pagina_alquimia?.presente;
    case "mts":
      return (z.mts?.length ?? 0) > 0;
    case "nidos":
      return !!z.nido_alfa;
    case "habitantes":
      return !!z.habitante_acrilico;
  }
}
