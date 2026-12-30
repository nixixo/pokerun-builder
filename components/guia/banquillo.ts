import { nombreCatalogoZ } from "./nombresZ";
import type { Slot } from "@/components/team-builder/types";

import { claveEspecie } from "@/components/shared/normalizar";

export type Ficha = { nombre: string; zona?: string; indice?: number; puesto?: number };
export type Reservas = Record<string, Slot>;
export type Cambio = { f: Ficha; puesto: number };

export function especieEquipo(nombre: string) {
  return claveEspecie(/ Galar$/i.test(nombre) ? nombre : nombreCatalogoZ(nombre));
}

export function clave(f: Ficha) {
  return f.zona ? "z:" + f.zona : "n:" + f.indice;
}

export function reservaDe(f: Ficha, reservas: Reservas) {
  const slot = reservas[clave(f)];
  return slot && especieEquipo(slot.name) === especieEquipo(f.nombre) ? slot : null;
}

// Los registros antiguos solo tienen especie. En caso de empate, primero
// asignar las capturas que no tienen una ficha guardada en el banquillo.
export function vincular(capturas: Ficha[], equipo: Slot[], reservas: Reservas) {
  const fichas = capturas.map(f => ({ ...f }));
  equipo.forEach(({ name }, puesto) => {
    if (!name.trim()) return;
    const especie = especieEquipo(name);
    const candidatas = fichas.filter(f => f.puesto === undefined && especieEquipo(f.nombre) === especie);
    const captura = candidatas.find(f => !reservaDe(f, reservas)) ?? candidatas[0];
    if (captura) captura.puesto = puesto;
    else fichas.push({ nombre: name, puesto });
  });
  return fichas;
}

// Validar el lote completo antes de escribir en el equipo o el historial.
export function intercambiar(
  equipo: Slot[], fichas: Ficha[], reservas: Reservas,
  cambios: (Cambio & { entrada: Slot })[], totalCapturas: number, nuzlocke: boolean,
) {
  const copia = { ...reservas };
  const altas: string[] = [];
  const manuales: { zona: string; nombre: string }[] = [];
  const nuevo = [...equipo];
  const puestos = new Set<number>();
  const entradas = new Set<string>();
  for (const { f, puesto, entrada } of cambios) {
    const id = clave(f);
    if (!equipo[puesto] || puestos.has(puesto) || entradas.has(id) || f.puesto !== undefined
        || !fichas.includes(f) || (nuzlocke && !f.zona)) {
      throw new Error("Revisa los puestos y las capturas seleccionadas.");
    }
    puestos.add(puesto);
    entradas.add(id);
    const anterior = fichas.find(a => a.puesto === puesto);
    if (anterior) {
      if (anterior.zona || anterior.indice !== undefined) copia[clave(anterior)] = equipo[puesto];
      else if (!nuzlocke) {
        copia["n:" + (totalCapturas + altas.length)] = equipo[puesto];
        altas.push(equipo[puesto].name);
      } else {
        const zona = "manual:" + crypto.randomUUID();
        copia["z:" + zona] = equipo[puesto];
        manuales.push({ zona, nombre: anterior.nombre });
      }
    }
    nuevo[puesto] = entrada;
    delete copia[id];
  }
  return { nuevo, copia, altas, manuales };
}
