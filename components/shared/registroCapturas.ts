import { codecJson } from "./preferenciaLocal";
export const principal = "pirineos de kalos";
export const frontera = "pirineos opcional";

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

export const REGISTRO_VACIO: Registro[] = [];
export const codecRegistro = codecJson<Registro[]>((value) => Array.isArray(value)
  ? value.filter((entry): entry is Registro => Array.isArray(entry) &&
    typeof entry[0] === "string" && (entry[1] === "capturado" || entry[1] === "perdido") &&
    (entry[2] === undefined || typeof entry[2] === "string"))
  : null);

export const historialCodec = codecJson<string[]>(v =>
  Array.isArray(v) ? v.filter(x => typeof x === "string") : null);
export const vacio: string[] = [];

export function fichasCapturadas(historial: string[], activo: boolean, registro: Registro[]) {
  return activo
    ? registro.flatMap(([zona, estado, nombre]) => estado === "capturado" && nombre ? [{ zona, nombre }] : [])
    : historial.map((nombre, indice) => ({ nombre, indice }));
}
