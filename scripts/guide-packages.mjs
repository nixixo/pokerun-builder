import guides from "../games/guides.json" with { type: "json" };
import catalogs from "../data-src/builder-catalogs.json" with { type: "json" };

export const keys = ["pokemon", "learnsets", "moves", "abilities", "items"];
export const guideKeys = ["zones", "evolutions", "battleMoves", "usefulItems"];

export function packages(test = process.env.NEXT_PUBLIC_TEST_CATALOG === "1") {
  const paths = new Set(Object.values(catalogs).flatMap(c => keys.map(k => c[k].toLowerCase())));
  return Object.entries(guides).flatMap(([id, config]) => {
    const fixture = id === "catalog-test";
    if (fixture && (!test || process.env.VERCEL === "1")) return [];
    if (!fixture && !Object.hasOwn(catalogs, id)) throw new Error("Guía sin catálogo: " + id);
    const catalog = fixture ? Object.fromEntries(keys.map(k => [k, "catalog-test/" + k + ".json"])) : catalogs[id];
    for (const key of guideKeys) {
      if (key === "zones" && !config.zones) continue;
      const file = config[key];
      if ((!fixture && file?.startsWith("catalog-test/")) || !/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.json$/.test(file ?? "") ||
          paths.has(file.toLowerCase()) || ["builder-catalogs.json", "empty-zones.json"].includes(file)) {
        throw new Error("Archivo inválido o repetido: " + id + "/" + key);
      }
      paths.add(file.toLowerCase());
    }
    if (config.map && (!config.zones || !/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.(png|webp|jpe?g)$/i.test(config.map))) {
      throw new Error("Mapa inválido: " + id);
    }
    if (config.spritePrefix && (!config.spritePrefix.startsWith("https://") || !config.spritePrefix.endsWith("/"))) {
      throw new Error("Prefijo de sprites inválido: " + id);
    }
    const legacy = id === "pokemon-z";
    return [{ id, catalog, config, fixture, legacy,
      route: legacy ? "/guia" : "/j/" + id + "/guia",
      prefix: legacy ? "guia" : "offline-" + id,
    }];
  });
}

// Fallar durante la preparación evita desplegar una guía imposible de abrir.
export function validateZones(id, zones, config = {}) {
  if (!Array.isArray(zones)) throw new Error(id + ": se esperaba una lista de zonas");
  const seen = new Set();
  for (const m of config.markers ?? []) {
    if (!m.id || seen.has(m.id) || !zones.some(z => z.id === m.zoneId) ||
        ![m.xPct, m.yPct].every(n => Number.isFinite(n) && n >= 0 && n <= 100) ||
        !["ciudad", "ruta", "secundaria"].includes(m.kind ?? "secundaria")) {
      throw new Error(id + ": marcador inválido " + m.id);
    }
    seen.add(m.id);
  }
  for (const zone of zones) {
    const fail = field => { throw new Error(id + "/" + zone.zona + ": falta " + field); };
    if (!zone.zona) fail("zona");
    for (const key of ["conexiones", "pokemon_salvajes", "objetos", "mts", "entrenadores", "intercambios", "notas_generales"]) {
      if (!Array.isArray(zone[key])) fail(key);
    }
    for (const wild of zone.pokemon_salvajes) {
      for (const key of ["nombre", "metodo", "porcentaje", "drop"]) {
        if (typeof wild[key] !== "string") fail("pokemon_salvajes." + key);
      }
    }
    for (const trainer of zone.entrenadores) {
      if (!trainer.nombre || !Array.isArray(trainer.equipo)) fail("entrenadores.equipo");
      for (const mon of trainer.equipo) {
        if (!mon.especie || !Array.isArray(mon.movimientos)) fail("equipo.especie o movimientos");
      }
    }
  }
}

// Por defecto se proyectan los movimientos del Builder en el formato de la guía.
// Z conserva su fichero ampliado con descripciones y categorías del juego.
export function guideMoves(moves) {
  return moves.map(m => {
    const type = m.type?.toLowerCase();
    if (!type || !["Physical", "Special", "Status"].includes(m.category)) {
      throw new Error("Tipo o categoría ausente en " + m.internal_name);
    }
    return {
      internalName: m.internal_name, name: typeof m.name === "string" ? m.name : m.name.es,
      typeApi: type, type: m.typeEs ?? type,
      categoryEn: m.category,
      category: { Physical: "Físico", Special: "Especial", Status: "Estado" }[m.category],
      basePower: m.power ?? 0, accuracy: m.accuracy ?? 100, pp: m.pp ?? 0,
      description: m.description?.es ?? "", flags: m.flags ?? "",
    };
  });
}
