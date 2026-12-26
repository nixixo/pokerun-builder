import type { Lugar } from "./lugares";
import type { Zone } from "./types";

// El recorrido distingue los regresos. Las capturas siguen usando la localidad original.
export function visitasDeGuia(lugares: Lugar[], zones: Zone[]) {
  return lugares.flatMap(lugar => {
    const grupos: number[][] = [];
    for (const i of lugar.entradas) {
      const anterior = grupos.at(-1);
      if (!anterior || anterior.at(-1)! + 1 !== i || /\d+\D{0,4}visita/i.test(zones[i].zona)) grupos.push([i]);
      else anterior.push(i);
    }
    if (grupos.length === 1) return [lugar];
    return grupos.map((entradas, n) => ({
      entradas, principal: entradas[0], clave: zones[entradas[0]].id,
      nombre: lugar.nombre + " · " + (n + 1) + "ª visita",
    }));
  }).sort((a,b) => a.principal - b.principal);
}
