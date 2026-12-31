import { guideKey } from "@/games/storage";
import { MAX_COPIA_BYTES } from "../shared/archivosPartida";
import { isValidSlot } from "../team-builder/utils/validation";
import { almacenLocal } from "../shared/almacenLocal";
import { collectionCodecs, visitCodec, activeZoneCodec } from "./progressIdentity";
import { esPendiente } from "./usePendientes";

const textos = (value: unknown) => Array.isArray(value) && value.every((v) => typeof v === "string");
const opcion = (...values: unknown[]) => (value: unknown) => values.includes(value);
const registro = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
type Campo = { key: string; defecto: unknown; validar: (value: unknown) => boolean; anterior?: string; migrar?: (raw: string) => unknown };

// Lista explícita: una copia de la Guía nunca puede escribir claves del Builder.
const campos: Record<string, Campo> = {
  zonasVisitadas: { key: "pokemon-z-guia-zonas-visitadas:v2", anterior: "pokemon-z-guia-zonas-visitadas", defecto: [], validar: textos, migrar: (raw) => [...visitCodec.leer(raw, new Set())] },
  ...Object.fromEntries(Object.entries(collectionCodecs).map(([category, codec]) => [category, {
    key: `pokemon-z-guia-progreso-${category}:v2`, anterior: `pokemon-z-guia-progreso-${category}`, defecto: [], validar: textos,
    migrar: (raw: string) => [...codec.leer(raw, new Set())],
  }])),
  pendientes: { key: "guia:pendientes:v1", defecto: [], validar: (v) => Array.isArray(v) && v.every(esPendiente) },
  reservas: { key: "guia:reservas:v1", defecto: {}, validar: v => registro(v) && Object.values(v).every(isValidSlot) },
  capturas: { key: "guia:capturas:v1", defecto: [], validar: (v) => Array.isArray(v) && v.every(n => typeof n === "string") },
  interruptores: { key: "guia:f3:v1", defecto: "0", validar: opcion("0", "1", "2") },
  capturasNuzlocke: { key: "guia:nuzlocke:capturas:v1", defecto: [], validar: (v) => Array.isArray(v) && v.every((entry) => Array.isArray(entry) && (entry.length === 2 || entry.length === 3) && typeof entry[0] === "string" && ["capturado", "perdido"].includes(entry[1]) && (entry.length === 2 || typeof entry[2] === "string")) },
  modoNuzlocke: { key: "guia:nuzlocke:activo:v1", defecto: false, validar: opcion(true, false) },
  nuzlockePlegado: { key: "guia:nuzlocke:plegado:v1", defecto: false, validar: opcion(true, false) },
  mostrarResueltas: { key: "guia:nuzlocke:resueltas:v1", defecto: false, validar: opcion(true, false) },
  batallaPlegada: { key: "guia:batallaColapsada", defecto: false, validar: opcion(true, false) },
  inicial: { key: "pokemon-z-guia-inicial", defecto: "", validar: opcion("", "Chespin", "Fennekin", "Froakie") },
  ultimaZona: { key: "guia:lastZoneIndex:v2", anterior: "guia:lastZoneIndex", defecto: "", validar: (v) => typeof v === "string", migrar: (raw) => activeZoneCodec.leer(raw, null) ?? "" },
  vista: { key: "guia:lastView", defecto: "lista", validar: opcion("lista", "mapa") },
  modo: { key: "guia:lastModo", defecto: "historia", validar: opcion("historia", "zonas") },
};

export type CopiaProgreso = { formato: "pokerun-guia"; version: 1; juego: string; fecha: string; progreso: Record<string, unknown> };
type Almacen = Pick<typeof almacenLocal, "leer" | "escribir">;


export function exportarProgreso(almacen: Almacen = almacenLocal, id = "pokemon-z"): CopiaProgreso {
  const progreso = Object.fromEntries(Object.entries(campos).map(([name, campo]) => {
    const raw = almacen.leer(guideKey(id, campo.key), campo.anterior && guideKey(id, campo.anterior));
    let value = campo.defecto;
    if (raw !== null) {
      if (id === "pokemon-z" && campo.migrar) value = campo.migrar(raw);
      else if (typeof campo.defecto === "boolean") value = raw === "1";
      else if (typeof campo.defecto === "string") value = raw;
      else { try { value = JSON.parse(raw); } catch { throw new Error(`No se pudo leer ${name}.`); } }
    }
    if (!campo.validar(value)) throw new Error(`El progreso de ${name} no es válido.`);
    return [name, value];
  }));
  return { formato: "pokerun-guia", version: 1, juego: id, fecha: new Date().toISOString(), progreso };
}

export function leerCopiaProgreso(texto: string, id = "pokemon-z"): CopiaProgreso {
  if (new TextEncoder().encode(texto).length > MAX_COPIA_BYTES) throw new Error("El archivo supera los 2 MB.");
  let copia: unknown;
  try { copia = JSON.parse(texto); } catch { throw new Error("El archivo no contiene un JSON válido."); }
  if (!registro(copia) || copia.formato !== "pokerun-guia" || copia.version !== 1 || copia.juego !== id || typeof copia.fecha !== "string" || !Number.isFinite(Date.parse(copia.fecha)) || !registro(copia.progreso)) {
    throw new Error("No es una copia compatible del progreso de este juego.");
  }
  const progreso = copia.progreso;
  if (!Object.hasOwn(progreso,"reservas")) progreso.reservas={};
  if (!Object.hasOwn(progreso, "capturas") && !Object.hasOwn(progreso, "interruptores")) {
    progreso.capturas = [];
    progreso.interruptores = "0";
  }
  if (Object.keys(progreso).length !== Object.keys(campos).length || Object.entries(campos).some(([name, campo]) => !Object.hasOwn(progreso, name) || !campo.validar(progreso[name]))) {
    throw new Error("La copia está incompleta o contiene datos de progreso inválidos.");
  }
  return copia as CopiaProgreso;
}

export function importarProgreso(copia: CopiaProgreso, almacen: Almacen = almacenLocal, id = "pokemon-z") {
  // Validación completa antes de la primera escritura, también para otros consumidores.
  const validada = leerCopiaProgreso(JSON.stringify(copia), id);
  for (const [name, campo] of Object.entries(campos)) {
    const value = validada.progreso[name];
    almacen.escribir(guideKey(id, campo.key), typeof value === "boolean" ? (value ? "1" : "0") : typeof value === "string" ? value : JSON.stringify(value));
  }
}
