import { clave } from "../normalizar";
import type { PokeType } from "./typeChart";
import flags from "./efectosMovimientos.json" with {type:"json"};

// Pokémon Z 2.19. PBS/moves: a contacto, j puño, k sonido, m pulso, n bomba.
// s = probabilidad de efecto adicional, c = ataque de corte del juego.
export function rasgos(codigo?: string): string {
  return codigo && Object.hasOwn(flags,codigo) ? flags[codigo as keyof typeof flags] : "";
}

const alias: Record<string,string> = {
  bolaluminosa:"bola luminosa", "lodo liquido":"lodoliquido",
  espejomagico:"espejo magico", "elec. estatica":"electricidad estatica",
  "absorber agua":"absorbe agua","absorber elec.":"absorbe elec.","absorber fuego":"absorbe fuego",
  "rompemold es":"rompemoldes","multiescam a":"compensacion",multiescama:"compensacion",
  "cromolente123":"cromolente","fuerza neuronal":"fuerza cerebral","ojo compuesto":"ojocompuesto",
  "scovillainit a":"scovillainita","baxcaliburi ta":"baxcaliburita","termoconve rsion":"termoconversion",
  "pod.gelido":"poder gelido","p.toxico":"punto toxico","cuerpo mal.":"cuerpo maldito",
  "abs. fuego":"absorbe fuego","abs.fuego":"absorbe fuego","abs.agua":"absorbe agua","cor. fuerte":"corte fuerte",
  "cuer. llama":"cuerpo llama","cue. puro":"cuerpo puro","toq.toxico":"toque toxico","cabezaroca":"cabeza roca",
  "f.interno":"foco interno","francotira.":"francotirador","cura natu.":"cura natural","voz valquiria":"voz de valquiria",
  "gema vol.":"gema voladora","panuelo elegido":"panuelo eleccion","campana concha":"cascabel concha",
  "cinturon experto":"cinta experto","cinturon de experto":"cinta experto","super mineral evolutivo":"supermin. evolutivo",
};
export function canon(nombre:string) {
  const k=clave(nombre);
  return Object.hasOwn(alias,k) ? alias[k] : k;
}

export const gemas: Record<string,PokeType> = {
  "gema fuego":"fire","gema agua":"water","gema electrica":"electric","gema planta":"grass",
  "gema hielo":"ice","gema lucha":"fighting","gema veneno":"poison","gema tierra":"ground",
  "gema voladora":"flying","gema psiquica":"psychic","gema bicho":"bug","gema roca":"rock",
  "gema fantasma":"ghost","gema dragon":"dragon","gema siniestra":"dark","gema acero":"steel","gema normal":"normal",
};
export const bayas: Record<string,PokeType> = {
  "baya caoca":"fire","baya pasio":"water","baya gualot":"electric","baya tamar":"grass",
  "baya rimoya":"ice","baya pomaro":"fighting","baya kebia":"poison","baya acardo":"ground",
  "baya kouba":"flying","baya payapa":"psychic","baya yecana":"bug","baya alcho":"rock",
  "baya drasi":"ghost","baya anjiro":"dragon","baya dillo":"dark","baya bariba":"steel","baya chilan":"normal",
};
export const limites: Record<string,PokeType> = {
  espesura:"grass","mar llamas":"fire",torrente:"water",enjambre:"bug",sobrecarga:"electric",
};
export const conversion: Record<string,PokeType>={"piel feerica":"fairy","coleoptero":"bug","voz fluida":"water"};
export const inmunidad: Record<string,PokeType> = {
  despiertallama:"fire",contraguardia:"flying",levitacion:"ground","absorbe agua":"water","absorbe fuego":"fire","absorbe elec.":"electric",
  pararrayos:"electric",colector:"water",herbivoro:"grass","cuerpo horneado":"fire","piel seca":"water",
};

// Los avisos nunca se suman al daño garantizado.
export const avisos: Record<string,string> = {
  corrosion:"Permite envenenar incluso a Acero y Veneno.",
  llamasfera:"Puede provocar quemaduras al final del turno.",
  allanamiento:"Puede ignorar barreras defensivas.",
  "baba magica":"El contacto reduce la Defensa Especial del atacante.",
  alerta:"Puede revelar un ataque del adversario.", madrugar:"Reduce el tiempo dormido.",
  lodoliquido:"Puede dañar a quien intente absorber PS.", "punto toxico":"Puede envenenar por contacto.",
  ventosas:"Evita el cambio forzado.", fuga:"No modifica el daño de este combate.", cacheo:"Puede revelar el objeto rival.",
  "nudillo puas":"Los golpes de contacto pueden causar hemorragia.",
  toxisfera:"Puede provocar intoxicación al final del turno.", "roca calor":"Prolonga el sol.",
  "roca lluvia":"Prolonga la lluvia.", refleluz:"Prolonga las pantallas defensivas.",
  "foco interno":"Puede evitar retrocesos.", impasible:"Puede ganar Velocidad tras un retroceso.",
  "capa toxica":"Puede colocar púas al recibir daño.", "amor filial":"Puede golpear dos veces. Solo se estima el primer impacto.",
  encadenado:"Los movimientos múltiples pueden golpear más veces. Solo se estima un impacto.",
  inmunidad:"Impide el envenenamiento.", ignorante:"Ignora ciertos cambios de estadísticas.",
  colera:"Puede potenciarse tras un crítico.", combustible:"Puede ganar Velocidad al recibir Fuego o Agua.",
  "mal sueno":"Daña al rival dormido.", "gran pesadilla":"Puede castigar al rival dormido.",
  rivalidad:"El daño depende del sexo de ambos Pokémon.", audaz:"Potencia ataques con retroceso.",
  surcavientos:"Puede potenciarse al recibir viento.", termoconversion:"Puede subir el Ataque al recibir Fuego.",
  iluminacion:"Puede reducir la precisión rival.", presion:"Aumenta el gasto de PP.",
  "espiritu vital":"Impide el sueño.", dinamo:"Puede cargar el próximo ataque eléctrico.",
  "ritmo propio":"Evita la confusión.", relampagueo:"Puede paralizar al contacto.",
  "piel herbacea":"Puede aumentar la Defensa en campo de hierba.",
  "hueso grueso":"No se ha confirmado una bonificación de daño en esta versión.",
  "cura natural":"Puede curar estados al cambiar.", "vista lince":"Evita bajadas de precisión.",
  periscopio:"Aumenta el riesgo de crítico.", afortunado:"Aumenta el riesgo de crítico.",
  francotirador:"Potencia los críticos.", caparazon:"Evita críticos.", "armadura batalla":"Evita críticos.",
  "cinta focus":"Puede evitar el KO, sin garantía.", "hierba blanca":"Puede anular una bajada de estadísticas.",
  "baya ziuela":"Puede curar un estado.", "baya atania":"Puede despertar al portador.",
  "baya lichi":"Puede subir el Ataque con pocos PS.", "tarjeta roja":"Puede forzar un cambio.",
  "seguro debilidad":"Recibir daño supereficaz puede potenciar ambos ataques.",
  "roca del rey":"Puede provocar retroceso.", "punta acero":"Castiga el contacto.",
  "toque toxico":"Puede envenenar por contacto.", brutalidad:"Puede causar hemorragia por contacto.",
  "cuerpo llama":"Puede quemar al contacto.", "electricidad estatica":"Puede paralizar al contacto.",
  "cabeza roca":"Evita el retroceso de ciertos ataques.", dicha:"Aumenta la probabilidad de efectos secundarios.",
  tenacidad:"Una bajada de estadísticas puede aumentar el Ataque.", competitivo:"Una bajada puede aumentar el Ataque Especial.",
  firmeza:"Puede aumentar la Defensa después de recibir daño.", autoestima:"Puede subir el Ataque tras un KO.",
  "relincho negro":"Puede subir el Ataque Especial tras un KO.", liviano:"Puede aumentar la velocidad al perder el objeto.",
  bromista:"Puede adelantar movimientos de estado.", gula:"Puede adelantar el consumo de ciertas bayas.",
  "toque magico":"Puede confundir al objetivo.", "alquimia vil":"Potencia el daño del veneno.",
  "cuerpo aureo":"Puede bloquear movimientos de estado.", sincronia:"Puede transmitir estados.",
  "cuerpo maldito":"Puede anular el último ataque.", "espejo magico":"Puede devolver movimientos de estado.",
  "disfraz":"El primer golpe puede ser absorbido. No cuentes con este daño hasta romper el disfraz.",
  "ilusion":"La especie mostrada puede ser otra.", impostor:"Las estadísticas cambian al transformarse.",
  rastro:"La habilidad efectiva depende del rival.", calco:"La habilidad efectiva depende del rival.",
};
