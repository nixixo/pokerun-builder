import type { Lugar } from "./lugares";
import { principal, frontera } from "../shared/registroCapturas";
export { unificarPirineos, type Registro } from "../shared/registroCapturas";

// Se comparte el cupo de captura, sin fusionar las visitas ni sus coleccionables.
export function localidadesCapturaZ(lugares: Lugar[]) {
  const costa = lugares.find(l => l.clave === frontera);
  if (!costa || !lugares.some(l => l.clave === principal)) return lugares;
  return lugares.filter(l => l !== costa).map(l => l.clave !== principal ? l : {
    ...l, entradas: [...l.entradas, ...costa.entradas].sort((a,b) => a-b),
  });
}
