import equipos from "./entrenadores-z-219.json" with { type: "json" };

// Aplicar después de restaurar los IDs. Conserva condiciones de inicial y metadatos de la guía.
export function aplicarEquiposZ(zonas) {
  for (const {zona, nombre, equipo} of equipos) {
    const t = zonas.find(z => z.id === zona)?.entrenadores.find(e => e.nombre === nombre);
    if (t?.equipo.length !== equipo.length) throw new Error("Revisar equipo de " + nombre);
    t.equipo = equipo.map(({original, ...datos}, i) => {
      const previo = t.equipo[i];
      if (![original, datos.especie].includes(previo.especie)) throw new Error(nombre + ": revisar " + previo.especie);
      return {...previo, ...datos};
    });
    t.equipo_fuente = "Pokémon Z v2.19";
    if (nombre === "Regente Belladona") t.notas = t.notas.replace("tener la Vidasfera", "llevar Cinta Experto");
    if (nombre === "Regente Anturia") t.notas = t.notas.replace(/Houndoom solo tiene ataques.*?en seco\./, "Chi-Yu lleva Vidasfera y puede usar Maquinación o restablecer el sol.");
    if (nombre === "Regente Cendera") t.notas = "Consejos de batalla: Aurorus lleva Banda Focus y puede usar Velo Aurora. Quita la nieve cuanto antes y evita enfrentarle un Pokémon de Agua débil a Liofilización. Reserva un ataque de prioridad para Weavile. Tiene dos Restaurar Todo.";
    for (const m of t.equipo) {
      if (m.especie === "Mega Glimmora") m.consejo = "Tiene Adaptable. Aprovecha su debilidad ×4 a Tierra.";
    }
  }
}
