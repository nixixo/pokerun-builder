// Pokémon Z v2.19, PBS/pokemon.txt (Evolutions) e items.txt.
// Ramas permanentes ausentes en la base de PokéAPI.
const niveles = [
  ["Nidoran", "Nidorina", 16], ["Nidoran", "Nidorino", 16],
  ["Hypno", "Fobeto", 65], ["Marowak", "Marolier", 65],
  ["Jynx", "Freyjynx", 65], ["Sudowoodo", "Sudrasil", 70],
  ["Mawile", "Maidible", 45], ["Zangoose", "Zanghoul", 52],
  ["Seviper", "Serdupla", 52], ["Banette", "Zippectre", 40],
  ["Luvdisc", "Luvourne", 60], ["Cherrim", "Cherrilier", 32],
  ["Phione", "Manaphy", 40], ["Audino", "Soundow", 40],
  ["Hawlucha", "Halcombate", 55], ["Maushold", "Gourmaus", 38],
];
const objetos = [
  ["Eevee", "Royaleon", "Peluca Regia"],
  ["Eevee", "Cefireon", "Pluma Eólica"],
  ["Sinistea", "Sinistcha", "Piedra Hoja"],
  ["Sinistea", "Sinistcha", "Piedra Hoja Imbuida"],
];
const extras = [
  ...niveles.map(([de, a, nivel]) => ({ de, a, nivel, metodo: "nivel" })),
  ...objetos.map(([de, a, objeto]) => ({ de, a, nivel: null, metodo: objeto, objeto })),
  { de: "Lunatone", a: "Constellar", nivel: null, metodo: "Subir de nivel con Solrock en el equipo" },
  { de: "Solrock", a: "Constellar", nivel: null, metodo: "Subir de nivel con Lunatone en el equipo" },
  { de: "Meltan", a: "Melmetal", nivel: null, metodo: "Amistad alta" },
];

export function completarZ(base) {
  const pares = new Set(extras.map(p => p.de + ">" + p.a));
  return base.filter(p => !pares.has(p.de + ">" + p.a)).concat(extras)
    .sort((x, y) => x.de.localeCompare(y.de) || x.a.localeCompare(y.a));
}
