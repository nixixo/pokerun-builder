import { recursoJson } from "@/components/shared/recursoJson";

type AbilityEntry = {
  description: string;
  descriptionEn?: string;
  nameEn?: string;
  customAbility?: boolean;
};

const Habilidades = recursoJson<Record<string, AbilityEntry>>(
  "/generated/abilities_descriptions.json",
  { etiqueta: "useAbilityDescriptions" }
);

// La guía abrevia nombres y a veces da dos alternativas separadas por "/".
const alias: Record<string, string> = {
  absfuego: "Absorbe Fuego", absorberfuego: "Absorbe Fuego", cuerllama: "Cuerpo Llama",
  corfuerte: "Corte Fuerte", toqtoxico: "Toque Tóxico", calco: "Rastro",
  podgelido: "Poder Gélido", cuepuro: "Cuerpo Puro", absorberagua: "Absorbe Agua",
  absorberelec: "Absorbe Elec.", ptoxico: "Punto Tóxico", curanatu: "Cura Natural",
  finterno: "Foco Interno", francotira: "Francotirador", absagua: "Absorbe Agua",
  cuerpomal: "Cuerpo Maldito", efectoesp: "Efecto Espora", multiescama: "Compensación",
  electricidadestatica: "Elec. Estática",
};
const clave = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
const indices = new WeakMap<Record<string, AbilityEntry>, Map<string, string>>();

export function useAbilityDescriptions() {
  const { datos } = Habilidades.useRecurso();

  function getAbilityDescription(abilityName: string): string | null {
    if (!datos || !abilityName) return null;
    let indice = indices.get(datos);
    if (!indice) {
      indice = new Map(Object.keys(datos).map(n => [clave(n), n]));
      indices.set(datos, indice);
    }
    const opciones = abilityName.split("/");
    return opciones.map(n => {
      const k = clave(n);
      const nombre = indice.get(k) ?? alias[k];
      const texto = datos[nombre]?.description;
      return texto && (opciones.length > 1 || alias[k] ? nombre + " · " + texto : texto);
    }).filter(Boolean).join(" ") || null;
  }

  return { getAbilityDescription, loaded: datos !== null };
}
