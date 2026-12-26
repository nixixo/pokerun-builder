import type { TrainerMon, Zone } from "./types";

// Guía oficial, modo normal, págs. 78–81.
export function ajustarF3(zones: Zone[], nivel: string): Zone[] {
  return zones.map(zone => {
    if (zone.id !== "zone-61084b8ac1974d4cb21f5fa2034f718c") return zone;
    return {
      ...zone,
      notas_generales: zone.notas_generales.filter(n => !n.startsWith("Modo normal y ")),
      entrenadores: zone.entrenadores.map(t => {
        if (t.nombre !== "Regente F3" || nivel === "0") return t;
        const [uno, dos, tres] = t.equipo;
        const naturaleza = "+At. Esp. / -Atq.";
        const equipo: TrainerMon[] = [
          { ...uno, naturaleza, objeto: "Super Mineral Evolutivo", movimientos: ["Cargagresión", "Psíquico", "Recuperación", "Triataque"] },
          { ...dos, naturaleza, objeto: "Mineral Evolutivo" },
          { ...tres, objeto: nivel === "2" ? "Vidasfera" : tres.objeto },
        ];
        if (nivel === "2") equipo.unshift({
          especie: "Pincurchin", nivel: "33", objeto: "Baya Acardo", habilidad: "Electrogénesis",
          naturaleza: "+Def. / -At. Esp.", movimientos: ["Electropico", "Recuperación", "Hidroariete", "Maldición"],
        });
        return { ...t, equipo };
      }),
    };
  });
}
