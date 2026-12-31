import { getEffectiveness, type PokeType } from "./typeChart";
import { bayas, canon, inmunidad } from "./efectos";

export type Defensa = {
  tipos: PokeType[];
  habilidad?: string | null;
  objeto?: string | null;
};

type Contexto = {
  inverso?: boolean;
  atacante?: string;
  rasgos?: string;
};

// La efectividad dispara efectos como Seguro Debilidad. No debe confundirse
// con el daño reducido por una baya, que se aplica después.
export function resolverDefensa(tipo: PokeType, defensor: Defensa, contexto: Contexto = {}) {
  const atacante = canon(contexto.atacante ?? "");
  const habilidad = atacante === "rompemoldes" ? "" : canon(defensor.habilidad ?? "");
  const objeto = canon(defensor.objeto ?? "");
  const rasgos = contexto.rasgos ?? "";
  const suelo = tipo === "ground" && objeto === "bola ferrea";
  const intrepido = atacante === "intrepido" && (tipo === "normal" || tipo === "fighting");
  let tipos = defensor.tipos;
  if (suelo) tipos = tipos.filter(t => t !== "flying");
  if (intrepido) tipos = tipos.filter(t => t !== "ghost");

  const base = getEffectiveness(tipo, tipos, contexto.inverso);
  const absorbe = !suelo && inmunidad[habilidad] === tipo;
  const inmune = absorbe
    || (habilidad === "antibalas" && rasgos.includes("n"))
    || (habilidad === "insonorizar" && rasgos.includes("k"))
    || (habilidad === "superguarda" && base <= 1);
  const globo = tipo === "ground" && objeto === "globo helio";
  const efectividad = inmune || globo ? 0 : base;
  const baya = bayas[objeto] === tipo && (efectividad > 1 || tipo === "normal")
    && atacante !== "nerviosismo";
  let factor = 1;
  if (habilidad === "sal purificadora" && tipo === "ghost") factor = 0.5;
  if (habilidad === "sebo" && tipo === "ice") factor = 0.5;
  if (tipo === "fire") {
    if (["sebo", "ignifugo", "pompa"].includes(habilidad)) factor = 0.5;
    if (habilidad === "piel seca") factor = 1.25;
    if (habilidad === "peluche") factor = 2;
  }
  const recibido = efectividad * factor * (baya ? 0.5 : 1);
  return { efectividad, absorbe, inmune, globo, baya, factor, recibido };
}

// Un tipo puede venir de varios rivales. Avisamos si al menos uno
// puede superar la defensa (por ejemplo, con Rompemoldes).
export type Amenaza = { type: PokeType; count: number; atacantes?: string[] };

export function riesgoPorTipo(ataque: Amenaza, defensor: Defensa, inverso = false) {
  const habilidades = ataque.atacantes?.length ? ataque.atacantes : [""];
  return Math.max(...habilidades.map(atacante =>
    resolverDefensa(ataque.type, defensor, { inverso, atacante }).recibido));
}

export function ventaja(tipo: PokeType, defensor: Defensa, inverso = false, atacante?: string | null) {
  return resolverDefensa(tipo, defensor, { inverso, atacante: atacante ?? "" }).recibido >= 2;
}
