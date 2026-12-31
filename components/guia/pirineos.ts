import type { Lugar } from "./lugares";

const principal = "pirineos de kalos";
const frontera = "pirineos opcional";

// Se comparte el cupo de captura, sin fusionar las visitas ni sus coleccionables.
export function localidadesCapturaZ(lugares: Lugar[]) {
  const costa = lugares.find(l => l.clave === frontera);
  if (!costa || !lugares.some(l => l.clave === principal)) return lugares;
  return lugares.filter(l => l !== costa).map(l => l.clave !== principal ? l : {
    ...l, entradas: [...l.entradas, ...costa.entradas].sort((a,b) => a-b),
  });
}

export type Registro = [clave:string, resultado:"capturado"|"perdido", pokemon?:string];

export function unificarPirineos(registro: Registro[]): Registro[] {
  if (!registro.some(([k]) => k === frontera)) return registro;
  // Si la partida ya contiene dos capturas, conservar la adicional en la caja.
  const anterior = registro.find(([k]) => k === principal);
  const costa = registro.find(([k]) => k === frontera)!;
  const ganaCosta = !anterior || (anterior[1] === "perdido" && costa[1] === "capturado");
  return registro.flatMap((r): Registro[] => {
    if (r[0] !== principal && r[0] !== frontera) return [r];
    if ((r === costa) === ganaCosta) return [[principal,r[1],...r.slice(2)] as Registro];
    return r[2] ? [["manual:pirineos-" + r[0],r[1],r[2]]] : [];
  });
}
