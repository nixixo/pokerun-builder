import { MAX_COPIA_BYTES } from "../shared/archivosPartida";
import type { Slot } from "../team-builder/types";
import { STORAGE_KEY, POKEDEX_KEY } from "../team-builder/utils/constants";
import { normalizarEquipo, isValidSlot } from "../team-builder/utils/validation";
import { almacenLocal } from "../shared/almacenLocal";
import { exportarProgreso, importarProgreso, leerCopiaProgreso, type CopiaProgreso } from "./progresoJson";

const clave = STORAGE_KEY + "-pokemon-z";
type Almacen = Pick<typeof almacenLocal, "leer" | "escribir">;
export type Importacion = { equipo?: Slot[]; guia?: CopiaProgreso; banco?: Slot[] };
function validarEquipo(datos: unknown) {
  const equipo = normalizarEquipo(datos);
  if (!equipo) throw new Error("Se necesitan seis puestos válidos con cuatro movimientos cada uno.");
  return equipo;
}
export function exportarPartida(almacen: Almacen = almacenLocal) {
  const guia = exportarProgreso(almacen);
  const raw = almacen.leer(clave);
  if (!raw) return guia;
  const equipo = validarEquipo(JSON.parse(raw));
  const copia = { ...guia, version: 2, equipo };
  leerPartida(JSON.stringify(copia));
  return copia;
}

export function leerPartida(texto: string): Importacion {
  if (new TextEncoder().encode(texto).length > MAX_COPIA_BYTES) throw new Error("El archivo supera los 2 MB.");
  let datos;
  try { datos = JSON.parse(texto); } catch { throw new Error("JSON inválido."); }
  if (Array.isArray(datos)) {
    const equipo = validarEquipo(datos.slice(0,6));
    if (datos.length === 6) return { equipo };
    if (datos.length !== 36 || !datos.every(s => isValidSlot(s) && s.name.trim())) throw new Error("Se esperan 6 titulares o 6 titulares y 30 reservas.");
    return { equipo, banco: datos.slice(6) };
  }
  if (datos?.version === 2) {
    const { equipo, ...guia } = datos;
    return { equipo: validarEquipo(equipo), guia: leerCopiaProgreso(JSON.stringify({...guia, version: 1})) };
  }
  return { guia: leerCopiaProgreso(texto) };
}

export function restaurarPartida(datos: Importacion, almacen: Almacen = almacenLocal) {
  const { equipo, guia, banco } = datos;
  if (banco && equipo) {
    const actual = exportarProgreso(almacen);
    actual.progreso.capturas = [...equipo,...banco].map(s=>s.name);
    actual.progreso.reservas = Object.fromEntries(banco.map((s,i)=>["n:"+(i+6),s]));
    actual.progreso.modoNuzlocke = false;
    importarProgreso(actual, almacen);
  } else if (guia) importarProgreso(guia, almacen);
  if (equipo) almacen.escribir(clave, JSON.stringify(equipo));
  almacen.escribir(POKEDEX_KEY,"pokemon-z");
}

export function alcance(datos: Importacion, es = true) {
  if (datos.banco) return es ? "Equipo, capturas y banquillo en modo normal" : "Team, catches and bench in normal mode";
  if (!datos.guia) return es ? "Solo equipo" : "Team only";
  if (!datos.equipo) return es ? "Solo progreso de la guía y banquillo" : "Guide progress and bench only";
  return es ? "Equipo, banquillo y progreso de la guía" : "Team, bench and guide progress";
}
