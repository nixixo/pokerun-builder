import { MAX_COPIA_BYTES } from "../shared/archivosPartida";
import type { Slot } from "../team-builder/types";
import { STORAGE_KEY, POKEDEX_KEY } from "../team-builder/utils/constants";
import { normalizarEquipo, isValidSlot } from "../team-builder/utils/validation";
import { almacenLocal } from "../shared/almacenLocal";
import { exportarProgreso, importarProgreso, leerCopiaProgreso, type CopiaProgreso } from "./progresoJson";

const clave = (id: string) => STORAGE_KEY + "-" + id;
type Almacen = Pick<typeof almacenLocal, "leer" | "escribir">;
export type Importacion = { equipo?: Slot[]; guia?: CopiaProgreso; banco?: Slot[] };
function validarEquipo(datos: unknown) {
  const equipo = normalizarEquipo(datos);
  if (!equipo) throw new Error("Se necesitan seis puestos válidos con cuatro movimientos cada uno.");
  return equipo;
}
export function exportarPartida(almacen: Almacen = almacenLocal, id = "pokemon-z") {
  const guia = exportarProgreso(almacen, id);
  const raw = almacen.leer(clave(id));
  if (!raw) return guia;
  const equipo = validarEquipo(JSON.parse(raw));
  const copia = { ...guia, version: 2, equipo };
  leerPartida(JSON.stringify(copia), id);
  return copia;
}

export function leerPartida(texto: string, id = "pokemon-z"): Importacion {
  if (new TextEncoder().encode(texto).length > MAX_COPIA_BYTES) throw new Error("El archivo supera los 2 MB.");
  let datos;
  try { datos = JSON.parse(texto); } catch { throw new Error("JSON inválido."); }
  if (datos?.formato === "pokerun-equipo") {
    if (datos.version !== 1 || datos.juego !== id) throw new Error("El equipo pertenece a otro juego o versión.");
    return { equipo: validarEquipo(datos.equipo) };
  }
  if (Array.isArray(datos)) {
    const equipo = validarEquipo(datos.slice(0,6));
    if (datos.length === 6) return { equipo };
    if (datos.length !== 36 || !datos.every(s => isValidSlot(s) && s.name.trim())) throw new Error("Se esperan 6 titulares o 6 titulares y 30 reservas.");
    return { equipo, banco: datos.slice(6) };
  }
  if (datos?.version === 2) {
    const { equipo, ...guia } = datos;
    return { equipo: validarEquipo(equipo), guia: leerCopiaProgreso(JSON.stringify({...guia, version: 1}), id) };
  }
  return { guia: leerCopiaProgreso(texto, id) };
}

export function restaurarPartida(datos: Importacion, almacen: Almacen = almacenLocal, id = "pokemon-z") {
  const { equipo, guia, banco } = datos;
  if (banco && equipo) {
    const actual = exportarProgreso(almacen, id);
    actual.progreso.capturas = [...equipo,...banco].map(s=>s.name);
    actual.progreso.reservas = Object.fromEntries(banco.map((s,i)=>["n:"+(i+6),s]));
    actual.progreso.modoNuzlocke = false;
    importarProgreso(actual, almacen, id);
  } else if (guia) importarProgreso(guia, almacen, id);
  if (equipo) almacen.escribir(clave(id), JSON.stringify(equipo));
  almacen.escribir(POKEDEX_KEY,id);
}

export function alcance(datos: Importacion, es = true) {
  if (datos.banco) return es ? "Equipo, capturas y banquillo en modo normal" : "Team, catches and bench in normal mode";
  if (!datos.guia) return es ? "Solo equipo" : "Team only";
  if (!datos.equipo) return es ? "Solo progreso de la guía y banquillo" : "Guide progress and bench only";
  return es ? "Equipo, banquillo y progreso de la guía" : "Team, bench and guide progress";
}
