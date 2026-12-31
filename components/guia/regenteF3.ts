import type { TrainerMon, Zone } from "./types";

// Pokémon Z v2.19, variantes de F3 por interruptores activados.
export function ajustarF3(zones: Zone[], nivel: string): Zone[] {
  return zones.map(zone => {
    if (zone.id !== "zone-61084b8ac1974d4cb21f5fa2034f718c") return zone;
    return {
      ...zone,
      notas_generales: zone.notas_generales.filter(n => !n.startsWith("Modo normal y ")),
      entrenadores: zone.entrenadores.map(t => {
        if (t.nombre !== "Regente F3" || nivel === "0") return t;
        const [uno, dos, tres] = t.equipo;
        const naturaleza = "Modesta";
        const ivNormal = nivel === "2" ? 24 : 18;
        const equipo: TrainerMon[] = [
          { ...uno, naturaleza, ivNormal, habilidad: nivel === "2" ? "Descarga" : "Rastro", objeto: "Super Mineral Evolutivo", movimientos: ["Cargagresión", "Psíquico", "Recuperación", "Triataque"] },
          { ...dos, naturaleza, ivNormal, objeto: "Mineral Evolutivo" },
          { ...tres, ivNormal, objeto: nivel === "2" ? "Vidasfera" : tres.objeto },
        ];
        if (nivel === "2") equipo.unshift({
          especie: "Pincurchin", nivel: "33", objeto: "Baya Acardo", habilidad: "Electrogénesis",
          naturaleza: "Agitada", ivNormal, movimientos: ["Electropico", "Hidroariete", "Recuperación", "Maldición"],
        });
        return { ...t, equipo };
      }),
    };
  });
}
