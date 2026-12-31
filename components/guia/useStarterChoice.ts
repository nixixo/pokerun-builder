// components/guia/useStarterChoice.ts
//
// Qué inicial eligió el jugador, persistido en localStorage.
//
// Los rivales llevan un inicial que depende del tuyo: esa ranura del equipo
// viene en el JSON como tres miembros con `condicion` ("Si elegiste Chespin",
// …) de los que solo se pelea uno. Sabiendo cuál elegiste se puede enseñar el
// que toca y, sobre todo, meterlo en el análisis de debilidades, del que hasta
// ahora quedaba fuera por no poder saber cuál era (ver battlePrep.ts).
//
import { useGuidePreference } from "@/games/useGuidePreference";
import type { Codec } from "@/components/shared/preferenciaLocal";

const STORAGE_KEY = "pokemon-z-guia-inicial";

export type Starter = "Chespin" | "Fennekin" | "Froakie";

export const STARTERS: Starter[] = ["Chespin", "Fennekin", "Froakie"];

/** Para el chip de color del selector. */
export const STARTER_TIPO: Record<Starter, string> = {
  Chespin: "Planta",
  Fennekin: "Fuego",
  Froakie: "Agua",
};

const codecInicial: Codec<Starter | null> = {
  leer: raw => STARTERS.includes(raw as Starter) ? raw as Starter : null,
  escribir: value => value ?? "",
};

export function useStarterChoice() {
  const [inicial, setInicial] = useGuidePreference(STORAGE_KEY, null, codecInicial);
  return { inicial, setInicial };
}

/**
 * Deja en el equipo solo el miembro condicional que corresponde al inicial
 * elegido. Sin elección devuelve el equipo tal cual, con las tres variantes:
 * es preferible enseñar de más que esconder al rival que te vas a encontrar.
 */
export function equipoSegunInicial<T extends { condicion?: string }>(
  equipo: T[],
  inicial: Starter | null
): T[] {
  if (!inicial) return equipo;
  const buscado = inicial.toLowerCase();
  return equipo.filter((m) => !m.condicion || m.condicion.toLowerCase().includes(buscado));
}

/** Si este equipo tiene la ranura que depende del inicial. */
export function tieneRanuraCondicional(equipo: { condicion?: string }[]) {
  return equipo.some((m) => m.condicion);
}
