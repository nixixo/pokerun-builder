import type { BaseStats } from "../team-builder/types";
import { resolverDefensa } from "@/components/shared/combate/defensa";
import { type PokeType } from "@/components/shared/combate/typeChart";
import { conversion, canon, rasgos, limites, inmunidad, bayas, gemas, avisos } from "@/components/shared/combate/efectos";

export type Ataque = { rasgos?: string; codigo?: string; infalible?: boolean; nombre: string; tipo: PokeType; potencia: number; especial: boolean; precision: number };
export type Combatiente = {
  ivNormal?: number; naturaleza?: string | null;
  impactos?: number; seguro?: boolean; bajas?: number;
  ps?: number; evoluciones?: number; consumido?: boolean;
  estado?: "normal" | "quemado" | "paralizado" | "envenenado" | "dormido";
  terreno?: "normal"|"grass"|"electric"|"psychic"|"misty";
  clima?: "normal" | "sol" | "lluvia" | "arena" | "granizo";
  nombre: string; nivel: number; stats: BaseStats; tipos: PokeType[];
  habilidad: string; objeto: string; ataques: Ataque[]; otros: string[];
};

export const habilidades = new Set(["sal purificadora","acometida","pedante","intimidacion","sebo","robustez","compensacion",
  "levitacion","absorbe agua","absorbe fuego","absorbe elec.","pararrayos","colector","herbivoro","rompemoldes",
  "liviano","firmeza","tenacidad","competitivo","autoestima","relincho negro",...Object.keys(limites),...Object.keys(inmunidad),"pelaje recio","energia pura","potencia","adaptable",
  "experto","puno ferreo","cortante","garra dura","megadisparador","potencia bruta","antibalas","pompa",
  "floracion","espanto","impulso","cromolente","fuerza cerebral","peluche","ignifugo","entusiasmo","ojocompuesto",
  "descarga","flaqueza","agallas","realeza","muro magico","nerviosismo","cuerpo puro","corte fuerte",
  "nado rapido","clorofila","sequia","llovizna","chorro arena","nevada","poder arena","antidoto",
  "poder gelido","respondon","gelido","velo arena","funda","manto niveo","silvano","herbogenesis",
  "aura dorada","aura feerica","aura oscura","rompeaura","piel feerica","coleoptero","voz fluida","voz de valquiria","intrepido","superguarda","filtro","roca solida","insonorizar","piel seca"]);
const potenciadores: Record<string, PokeType> = {
  "tela silvana":"fairy", carbon:"fire", "agua mistica":"water", iman:"electric", "semilla milagro":"grass",
  antiderretir:"ice", "cinturon negro":"fighting", "flecha venenosa":"poison", "arena fina":"ground",
  "pico afilado":"flying", "cuchara torcida":"psychic", "polvo plata":"bug", "piedra dura":"rock",
  hechizo:"ghost", "colmillo dragon":"dragon", "gafas de sol":"dark", "revestim. metalico":"steel",
  "panuelo seda":"normal",
};
export const objetos = new Set(["cinta fuerte","gafas especiales","panuelo eleccion",
  "cinta eleccion","gafas eleccion","vidasfera","cinta experto","banda focus","globo helio",...Object.keys(potenciadores),
  ...Object.keys(bayas),...Object.keys(gemas),"chaleco asalto","coraza asalto","mineral evolutivo",
  "supermin. evolutivo","lupa","telescopio","guante de boxeo","bola luminosa","casco dentado",
  "baya aranja","baya zidra","restos","cascabel concha","lodo negro","bola ferrea","canon de mano","espada valiente","hierba blanca","seguro debilidad","baya ziuela"]);

export function cobertura(nombre:string, objeto=false) {
  const k=canon(nombre);
  if (!k || ["ninguno","no especificado","no especificada","-"].includes(k)) return "Sin especificar";
  if (k.includes("/")) return "Alternativas sin confirmar";
  if ((objeto?objetos:habilidades).has(k)) return "Con reglas de cálculo";
  if (Object.hasOwn(avisos,k)) return "Solo aviso · " + avisos[k];
  if (objeto && /ita( [xyz])?$/.test(k)) return "Solo aviso · No se simula la megaevolución";
  return "Efecto no simulado";
}

export function nivelEquipo(rivales: { nivel: string }[]) {
  return Math.max(0,...rivales.map(r => Number(r.nivel)).filter(n => n > 0 && n <= 100));
}

// Orden de PBNatures en Z. Cada fila aumenta una estadística y cada columna reduce otra.
const naturalezas = [
  "Fuerte","Huraña","Audaz","Firme","Pícara",
  "Osada","Dócil","Plácida","Agitada","Floja",
  "Miedosa","Activa","Seria","Alegre","Ingenua",
  "Modesta","Afable","Mansa","Tímida","Alocada",
  "Serena","Amable","Grosera","Cauta","Rara",
];
const atributos = ["ATK","DEF","SPE","SP.ATK","SP.DEF"];
function stat(c: Combatiente, nombre: keyof BaseStats) {
  if (nombre==="HP" && canon(c.nombre)==="shedinja") return 1;
  // PTrainer_NPCTrainers de Z 2.19, modo normal. Sin datos se mantiene el perfil medio.
  const ev = c.ivNormal == null ? 0 : Math.min(85, Math.floor(c.nivel*3/2));
  const base = Math.floor((2*c.stats[nombre]+(c.ivNormal ?? 15)+Math.floor(ev/4))*c.nivel/100);
  if (nombre==="HP") return base+c.nivel+10;
  const n = naturalezas.indexOf(c.naturaleza ?? "");
  const aumento = atributos[Math.floor(n/5)]===nombre ? 10 : 0;
  const perdida = atributos[n%5]===nombre ? 10 : 0;
  return Math.floor((base+5)*(100+aumento-perdida)/100);
}

function objeto(c:Combatiente) {
  return c.consumido || (c.seguro && canon(c.objeto)==="seguro debilidad") ? "" : canon(c.objeto);
}
function superMineral(c:Combatiente) {
  return objeto(c)==="supermin. evolutivo" && (c.evoluciones ?? 0)>=2;
}
const tiempos: Record<string,Combatiente["clima"]> = {
  sequia:"sol", llovizna:"lluvia", nevada:"granizo", "chorro arena":"arena",
};

export function campoCompartido(grupo:Combatiente[]) {
  const climas=new Set(grupo.map(m=>tiempos[canon(m.habilidad)]).filter(Boolean));
  const clima=grupo.find(m=>m.clima)?.clima ?? (climas.size===1 ? [...climas][0] : "normal");
  const terreno=grupo.find(m=>m.terreno)?.terreno ?? (grupo.some(m=>canon(m.habilidad)==="herbogenesis")?"grass":"normal");
  return grupo.map(m=>({...m,clima,terreno} as Combatiente));
}

function tiempo(a:Combatiente,d:Combatiente) {
  const opcion=a.clima ?? d.clima;
  if (opcion) return opcion;
  const x=tiempos[canon(a.habilidad)], y=tiempos[canon(d.habilidad)];
  if (x && y && x!==y) return "normal";
  return x || y || "normal";
}

function campo(a:Combatiente,d:Combatiente) {
  return a.terreno ?? d.terreno ?? ([a,d].some(x=>canon(x.habilidad)==="herbogenesis") ? "grass" : "normal");
}
function enSuelo(c:Combatiente) {
  return objeto(c)==="bola ferrea" || (!c.tipos.includes("flying") && canon(c.habilidad)!=="levitacion" && objeto(c)!=="globo helio");
}
const auras: Record<string,PokeType>={"aura dorada":"electric","aura feerica":"fairy","aura oscura":"dark"};

function estadoReal(c:Combatiente,rival:Combatiente) {
  return objeto(c)==="baya ziuela" && canon(rival.habilidad)!=="nerviosismo" ? "normal" : c.estado;
}

export function velocidad(c:Combatiente, rival:Combatiente, entrada:boolean) {
  const h=canon(c.habilidad), item=objeto(c), clima=tiempo(c,rival);
  let v=stat(c,"SPE");
  if ((entrada && h==="acometida") || (!entrada && h==="impulso")) v*=1.5;
  if (item==="panuelo eleccion" || superMineral(c)) v*=1.5;
  if (h==="poder gelido" && clima==="granizo") v*=1.5;
  if (h==="silvano" && campo(c,rival)==="grass") v*=1.3;
  if (item==="bola ferrea") v/=2;
  if (h==="liviano" && c.objeto && canon(c.objeto)!=="ninguno" &&
    (!item || (c.estado && c.estado!=="normal" && estadoReal(c,rival)==="normal"))) v*=2;
  if (estadoReal(c,rival)==="paralizado") v/=4;
  if ((h==="nado rapido" && clima==="lluvia") || (h==="clorofila" && clima==="sol")) v*=2;
  return Math.round(v);
}

export function estimar(a:Combatiente,d:Combatiente,m:Ataque,inverso:boolean,entrada:boolean) {
  const ha=canon(a.habilidad), hd=canon(d.habilidad), item=objeto(a), defensa=objeto(d);
  const rompe=ha==="rompemoldes", clima=tiempo(a,d);
  const activo=rompe ? "" : hd;
  const datos=m.rasgos ?? rasgos(m.codigo), puno=datos.includes("j");
  const contacto=datos.includes("a") && !(puno && item==="guante de boxeo");
  const bruta=ha==="potencia bruta" && datos.includes("s");
  const ps=a.ps ?? 100, vida=d.ps ?? 100;
  const convertido=m.tipo==="normal" ? conversion[ha] : undefined;
  const tipo=ha==="voz de valquiria" && datos.includes("k") ? "ice" : convertido || m.tipo;
  const fisico=!m.especial;
  const terreno=campo(a,d);
  const efectos:string[]=[];
  if (clima!=="normal") efectos.push("Clima · "+clima);
  const respuesta = resolverDefensa(tipo, { tipos: d.tipos, habilidad: hd, objeto: defensa },
    { inverso, atacante: ha, rasgos: datos });
  const { efectividad, absorbe } = respuesta;
  if (respuesta.inmune) efectos.push(d.habilidad+" · inmunidad");
  if (respuesta.globo) efectos.push("Globo Helio · inmunidad mientras siga intacto");
  let factor=efectividad;
  let ataque=stat(a,fisico?"ATK":"SP.ATK"), resiste=stat(d,fisico?"DEF":"SP.DEF");
  function mult(origen:string,valor:number,parte:"daño"|"ataque"|"defensa"="daño") {
    if (!efectividad) return;
    if (parte==="ataque") ataque*=valor;
    else if (parte==="defensa") resiste*=valor;
    else factor*=valor;
    efectos.push(origen+" · "+parte+" ×"+Number(valor.toFixed(2)));
  }
  if (tipo!==m.tipo) efectos.push(a.habilidad+" · cambio de tipo");
  if (convertido) mult(a.habilidad,1.2);
  if (auras[ha]===tipo || auras[hd]===tipo) mult("Aura",ha==="rompeaura" || hd==="rompeaura"?2/3:4/3);
  if (terreno!=="normal" && terreno===tipo && enSuelo(a)) mult("Terreno",1.5);
  if (terreno==="grass" && ["BULLDOZE","EARTHQUAKE","MAGNITUDE"].includes(m.codigo ?? "")) mult("Campo de hierba",.5);
  if (terreno==="grass" && ha==="silvano" && fisico) mult(a.habilidad,1.3,"ataque");
  if (terreno==="misty" && tipo==="dragon" && enSuelo(d)) mult("Campo de niebla",.5);
  if (a.tipos.includes(tipo)) mult(ha==="adaptable" ? "Adaptable" : "Mismo tipo",ha==="adaptable"?2:1.5);
  if (ha==="realeza") mult(a.habilidad,1.5);
  if (ha==="acometida" && entrada && fisico) mult(a.habilidad,1.2,"ataque");
  if (ha==="descarga" && (stat(d,"DEF")<stat(d,"SP.DEF"))===fisico) mult(a.habilidad,1.5,"ataque");
  const bajada=hd==="espanto" || (hd==="intimidacion" && ha!=="corte fuerte");
  let etapas=0;
  if (bajada && ha!=="cuerpo puro") {
    if ((hd==="intimidacion")===fisico) {
      etapas=ha==="respondon"?1:-1;
      efectos.push(d.habilidad+" · "+(etapas>0?"Respondón +1":"−1")+" nivel");
    }
    if (ha===(fisico?"tenacidad":"competitivo")) {
      etapas+=2;
      efectos.push(a.habilidad+" · +2 niveles por la bajada rival");
    }
    if (etapas<0 && item==="hierba blanca") {
      etapas=0;
      efectos.push("Hierba Blanca · anula la bajada y se consume");
    }
  }
  if (a.seguro && canon(a.objeto)==="seguro debilidad") {
    etapas+=ha==="respondon"?-2:2;
    efectos.push("Seguro Debilidad activado");
  }
  if (a.bajas && ha===(fisico?"autoestima":"relincho negro")) {
    etapas+=a.bajas;
    efectos.push(a.habilidad+" · +"+a.bajas+" por KO");
  }
  if (etapas) mult("Niveles acumulados",etapas>0?1+Math.min(6,etapas)/2:2/(2-etapas),"ataque");
  if (hd==="firmeza" && fisico && d.impactos) mult("Firmeza",1+Math.min(6,d.impactos)/2,"defensa");
  for (const [mon,otro] of [[a,d],[d,a]]) {
    if (mon.estado && mon.estado!=="normal" && estadoReal(mon,otro)==="normal") efectos.push(mon.nombre+" · Baya Ziuela cura el estado y se consume");
  }
  if (fisico && ["energia pura","potencia"].includes(ha)) mult(a.habilidad,2,"ataque");
  if (fisico && ha==="entusiasmo") mult(a.habilidad,1.5,"ataque");
  if (ha==="flaqueza" && ps<=50) mult(a.habilidad,.5,"ataque");
  if (limites[ha]===tipo && ps<=100/3) mult(a.habilidad,1.5,"ataque");
  if (fisico && estadoReal(a,d) && estadoReal(a,d)!=="normal" && ha==="agallas") mult(a.habilidad,1.5,"ataque");
  else if (fisico && estadoReal(a,d)==="quemado") mult("Quemadura",.5);
  if ((ha==="pedante" && tipo==="psychic") || (ha==="floracion" && tipo==="grass")
    || (ha==="experto" && m.potencia<=60) || (ha==="megadisparador" && datos.includes("m"))
    || (ha==="cortante" && datos.includes("c"))) mult(a.habilidad,1.5);
  if (ha==="puno ferreo" && puno) mult(a.habilidad,1.2);
  if (ha==="garra dura" && datos.includes("a")) mult(a.habilidad,4/3);
  if (bruta) mult(a.habilidad,1.3);
  if (ha==="cromolente" && efectividad<1) mult(a.habilidad,2);
  if (ha==="fuerza cerebral" && efectividad>1) mult(a.habilidad,1.25);
  if (ha==="pompa" && tipo==="water") mult(a.habilidad,2);
  if (ha==="poder gelido" && tipo==="ice" && clima==="granizo") mult(a.habilidad,1.5);
  if (ha==="poder arena" && clima==="arena" && ["ground","rock","steel"].includes(tipo)) mult(a.habilidad,1.3);
  if (["sol","lluvia"].includes(clima) && ["fire","water"].includes(tipo)) mult("Clima",(clima==="sol")===(tipo==="fire")?1.5:.5);
  if (clima==="arena" && d.tipos.includes("rock") && m.especial) mult("Arena",1.5,"defensa");
  if (respuesta.factor !== 1) mult(d.habilidad, respuesta.factor);
  if ((activo==="compensacion" && vida===100) || (activo==="pelaje recio" && fisico)
    || (activo==="peluche" && tipo!=="fire" && datos.includes("a"))) mult(d.habilidad,.5);
  if (["filtro","roca solida"].includes(activo) && efectividad>1) mult(d.habilidad,.75);
  if (item===(fisico?"cinta fuerte":"gafas especiales")) mult(a.objeto,1.1);
  if (item===(fisico?"cinta eleccion":"gafas eleccion")) mult(a.objeto,1.5,"ataque");
  if (item==="bola luminosa" && /^(pikachu|raichu)\b/i.test(a.nombre)) mult(a.objeto,/^pikachu/i.test(a.nombre)?1.75:1.5,"ataque");
  if (item==="canon de mano" && datos.includes("m")) mult(a.objeto,1.3);
  if (item==="espada valiente" && datos.includes("c")) mult(a.objeto,/^kricketune/i.test(a.nombre)?1.5:1.3);
  if (item==="guante de boxeo" && puno) mult(a.objeto,1.15);
  if (canon(m.nombre)==="acrobata" && (!item || item==="ninguno" || item==="gema voladora")) mult("Acróbata",2);
  if (potenciadores[item]===tipo) mult(a.objeto,1.2);
  if (gemas[item]===tipo) mult(a.objeto+" (se consume)",1.3);
  if (item==="vidasfera") mult(a.objeto,1.3);
  if (item==="cinta experto" && efectividad>1) mult(a.objeto,1.2);
  if (superMineral(a)) mult(a.objeto,1.5);
  if (superMineral(d) || (defensa==="mineral evolutivo" && d.evoluciones)) mult(d.objeto,1.5,"defensa");
  if (defensa==="chaleco asalto" && m.especial) mult(d.objeto,1.5,"defensa");
  // En la versión 2.19 la comprobación real es pbIsSpecial?, aunque la ficha dice Defensa.
  if (defensa==="coraza asalto" && m.especial) mult("Coraza Asalto (especial en v2.19)",1.4,"defensa");
  if (defensa==="bola ferrea" && fisico) mult(d.objeto,1.25,"defensa");
  if (respuesta.baya) mult(d.objeto+" (se consume)",.5);
  if (ha==="nerviosismo" && defensa.startsWith("baya ")) efectos.push("Nerviosismo · impide consumir la baya");
  let precision=m.precision;
  if (!m.infalible) {
    if ((activo==="velo arena" && clima==="arena") || (activo==="manto niveo" && clima==="granizo")) precision*=.8;
    if (ha==="ojocompuesto") precision*=1.3;
    if (ha==="entusiasmo" && fisico) precision*=.8;
    if (item==="lupa") precision*=1.1;
    if (item==="telescopio" && velocidad(a,d,entrada)<velocidad(d,a,entrada)) precision*=1.2;
  }
  precision=Math.min(100,Math.round(precision));
  const hp=stat(d,"HP");
  const dano=((2*a.nivel/5+2)*m.potencia*ataque/Math.max(1,resiste)/50+2)*factor*100/hp;
  const aguanta=vida===100 && (activo==="robustez" || defensa==="banda focus");
  const limite=aguanta ? Math.min(99,Math.round(100*(hp-1)/hp)) : Infinity;
  const min=Math.min(limite,hp===1 && dano>0 ? 100 : Math.floor(dano*.75));
  const max=Math.min(limite,hp===1 && dano>0 ? 100 : Math.ceil(dano*1.15));
  if (aguanta && dano*1.15>=100) efectos.push("Con PS completos aguanta un golpe individual con 1 PS");
  if (max>0 && min<vida) {
    const si=max>=vida?"Si sobrevive, ":"Tras el golpe, ";
    if (hd==="firmeza" && (d.impactos ?? 0)<6) efectos.push(si+"Firmeza aumenta la Defensa un nivel para el próximo golpe.");
    if (defensa==="seguro debilidad" && efectividad>1) efectos.push(si+"Seguro Debilidad se consume y "+(hd==="respondon"?"reduce":"sube")+" ambos ataques dos niveles.");
    if (hd==="liviano" && (defensa==="seguro debilidad" && efectividad>1 || defensa==="banda focus" && aguanta && dano*1.15>=100)) efectos.push("Liviano duplicará la Velocidad si se consume el objeto.");
  }
  let coste=0;
  if (efectividad && ha!=="muro magico") {
    if (item==="vidasfera" && !bruta) {coste+=10; efectos.push("Vidasfera · pierdes un 10 % al golpear");}
    if (contacto && defensa==="casco dentado") {coste+=100/6; efectos.push("Casco Dentado · el atacante pierde 1/6 de sus PS");}
    if (contacto && hd==="punta acero") {coste+=12.5; efectos.push("Punta Acero · el atacante pierde 1/8 de sus PS");}
  }
  if (max && item==="cascabel concha" && !bruta) {
    const cura=Math.min(min,vida)*hp/stat(a,"HP")/5;
    coste-=Math.min(cura,100-ps);
    efectos.push("Cascabel Concha · recupera un 20 % del daño causado");
  }
  // La baya puede activarse dentro del intervalo. Incluir ambos lados del umbral.
  const baya=ha!=="nerviosismo" && (defensa==="baya zidra" || defensa==="baya aranja");
  const curacion=defensa==="baya zidra"?Math.floor(hp/4)*100/hp:1000/hp;
  if (baya && max>0 && min<vida && vida-max<=50) efectos.push(d.objeto+" · "+(vida-min>50 || max>=vida?"puede activarse":"se activa")+" si sobrevive a la mitad de PS o menos");
  const absorcion=absorbe && ["absorbe agua","absorbe elec.","piel seca"].includes(activo);
  if (absorcion) efectos.push("Recupera hasta un cuarto de los PS");
  if (absorbe && ["pararrayos","colector","herbivoro","cuerpo horneado"].includes(activo)) efectos.push("Puede mejorar sus estadísticas para el siguiente golpe");
  const fin=defensa==="restos" || (defensa==="lodo negro" && d.tipos.includes("poison")) ? Math.floor(hp/16)*100/hp
    : defensa==="lodo negro" && hd!=="muro magico" ? -12.5 : 0;
  if (fin && min<vida) efectos.push(d.objeto+(fin>0?" · recuperación al final del turno":" · daña a su portador"));
  const arena=clima==="arena" && !d.tipos.some(t=>["rock","ground","steel"].includes(t)) && !["velo arena","poder arena","impetu arena"].includes(hd);
  const granizo=clima==="granizo" && !d.tipos.includes("ice") && !["gelido","manto niveo","poder gelido"].includes(hd);
  const ambiental=(arena||granizo) && !["funda","muro magico"].includes(hd) ? -6.25 :
    clima==="granizo" && hd==="gelido" ? 6.25 : 0;
  const hierba=terreno==="grass" && enSuelo(d) ? 6.25 : 0;
  if (ambiental) efectos.push(ambiental>0?"Gélido · recuperación":"Desgaste por clima");
  if (hierba) efectos.push("Campo de hierba · recuperación");
  const antidoto=hd==="antidoto" && estadoReal(d,a)==="envenenado";
  const estado=antidoto?12.5:hd!=="muro magico" && (estadoReal(d,a)==="envenenado" || estadoReal(d,a)==="quemado")?-12.5:0;
  if (estado) efectos.push(antidoto?"Antídoto · recupera PS":"Desgaste por estado");
  function restante(golpe:number) {
    let quedan=vida-golpe;
    if (quedan<=0) return 0;
    if (baya && golpe>0 && quedan<=50) quedan+=curacion;
    if (absorcion) quedan+=25;
    for (const efecto of [ambiental,hierba,fin,estado]) {
      quedan=Math.min(100,quedan+efecto);
      if (quedan<=0) return 0;
    }
    return quedan;
  }
  const puntos=[min,max,vida-50,vida-49,vida-1].filter(x=>x>=min && x<=max).map(restante);
  const psMin=Math.floor(Math.min(...puntos)), psMax=Math.ceil(Math.max(...puntos));
  if (max<vida && psMin===0) efectos.push("Riesgo de KO por desgaste al final del turno");
  return {...m,tipo,precision,efectividad,min,max,efectos,coste,psMin,psMax,ko:max>=vida || psMin===0,
    valor:efectividad ? (min>=vida?100:Math.min(min,vida-psMax)*100/vida)*precision/100 : -Infinity};
}
export function evaluar(aliado: Combatiente, rival: Combatiente, inverso: boolean, entrada: boolean) {
  const ataques = aliado.ataques.map(m=>estimar(aliado,rival,m,inverso,entrada))
    .sort((a,b)=>b.valor-a.valor || b.max-a.max);
  const peligros = rival.ataques.map(m=>estimar(rival,aliado,m,inverso,entrada)).sort((a,b)=>b.max-a.max);
  const velocidadRelativa = Math.sign(velocidad(aliado,rival,entrada)-velocidad(rival,aliado,entrada));
  return { aliado, ataques, peligros, velocidadRelativa };
}

export type Cruce = ReturnType<typeof evaluar>;
export const estilos = ["Conservadora","Equilibrada","Agresiva"] as const;

export function estrategias(cruces: Cruce[], siguientes: Cruce[][]) {
  return estilos.map((estilo,i) => {
    function puntuar(c: Cruce) {
      const ataque = c.ataques[0];
      const peor=c.peligros[0];
      const riesgo = Math.max(peor?.ko ? 100 : 0,(peor?.max ?? 100)*100/(c.aliado.ps ?? 100));
      const fuerza = ataque?.efectividad ? ataque.valor : 0;
      const ventaja = c.velocidadRelativa*10;
      const coste = ataque?.coste ?? 0;
      // Si es el único con buena cobertura más adelante, evitar exponerlo ahora.
      const reserva = siguientes.some(grupo => grupo.some(x=>x.aliado===c.aliado && x.ataques[0]?.min>=60)
        && !grupo.some(x=>x.aliado!==c.aliado && x.ataques[0]?.min>=60));
      // Para Nuzlocke el peor golpe manda. Desempatar por daño y velocidad.
      if (i===0) return -(riesgo+coste)*150 + fuerza + ventaja;
      if (i===1) return fuerza-(riesgo+coste)*.65+ventaja-(reserva?20:0);
      return fuerza+ventaja*2-riesgo*.15;
    }
    const orden = [...cruces].sort((a,b)=>puntuar(b)-puntuar(a));
    return { estilo, orden };
  });
}
