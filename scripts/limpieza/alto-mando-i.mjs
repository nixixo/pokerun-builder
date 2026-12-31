// Pokémon Z v2.19, Data/trainers.dat y PBS/items.txt. El DOCX indica Vidasfera en ambos casos.
export function corregirAltoMandoI(zonas) {
  for (const zona of zonas) {
    for (const rival of zona.entrenadores ?? []) {
      if (rival.secuencia !== "Alto Mando I") continue;
      for (const mon of rival.equipo) {
        if (rival.nombre === "Alto Caballero Narciso" && mon.especie === "Gengar") mon.objeto = "Globo Helio";
        if (rival.nombre === "Alta Dama Malva" && mon.especie === "Haxorus") mon.objeto = "Nudillo Púas";
      }
    }
    zona.notas_generales = zona.notas_generales?.map(texto => texto
      .replace("Haxorus es el mayor peligro, Vidasfera + Danza Dragón es una demoledora, además tienen Veneno para las Hadas, algún Pokémon de tipo Hielo será lo mejor.", "Haxorus lleva Nudillo Púas. Sus ataques de contacto pueden causar Hemorragia. Cuidado con Danza Dragón y Puya Nociva contra las Hadas.")
      .replace("Gengar cuenta con ataques muy variados,", "El Gengar real lleva Globo Helio y es inmune a Tierra hasta que un golpe lo rompa. Por su cobertura,"));
  }
}
