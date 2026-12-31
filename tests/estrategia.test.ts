import { test } from "node:test";
import { equal, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { estrategias, estimar, evaluar, nivelEquipo, type Ataque, type Combatiente } from "../components/guia/estrategia";
import { habilidadActiva } from "../components/shared/equipamiento";
import { isValidSlot, normalizarEquipo } from "../components/team-builder/utils/validation";
import type { Zone } from "../components/guia/types";

const stats = { HP:100, ATK:100, DEF:100, "SP.ATK":100, "SP.DEF":100, SPE:100 };
const tierra: Ataque = {nombre:"Terratemblor",tipo:"ground",potencia:60,especial:false,precision:100};
const roca: Ataque = {...tierra,nombre:"Tumba Rocas",tipo:"rock"};
const gogoat: Combatiente = {nombre:"Gogoat",nivel:28,tipos:["grass"],stats,habilidad:"Acometida",objeto:"Cinta Fuerte",ataques:[tierra,roca],otros:[]};
const magcargo: Combatiente = {...gogoat,nombre:"Magcargo",nivel:29,tipos:["rock","fire"],habilidad:"",objeto:""};
const crobat: Combatiente = {...magcargo,nombre:"Crobat",tipos:["poison","flying"]};

test("Merlot conserva 28, 28 y 29 y se usa el máximo de cada combate",()=>{
  const zonas: Zone[]=JSON.parse(readFileSync("data-src/pokemon_z_guia.json","utf8"));
  const importantes=zonas.flatMap(z=>z.entrenadores.filter(t=>t.tipo==="importante"&&t.equipo.length));
  for(const t of importantes) equal(nivelEquipo(t.equipo),Math.max(...t.equipo.map(m=>Number(m.nivel))),t.nombre);
  const equipo=importantes.find(t=>t.nombre==="Capitán Merlot")!.equipo;
  equal(nivelEquipo(equipo),29);
  equal(equipo.map(m=>m.nivel).join(","),"28,28,29");
  equal(nivelEquipo([]),0);
});

test("Acometida y Cinta Fuerte favorecen el daño físico y solo Acometida cambia la velocidad al entrar",()=>{
  const antes=evaluar(magcargo,gogoat,false,true);
  const luego=evaluar(magcargo,gogoat,false,false);
  equal(antes.velocidadRelativa,-1);
  equal(luego.velocidadRelativa,1);
  equal(antes.peligros[0].efectividad,4);
  ok(antes.peligros[0].max>luego.peligros[0].max);
  ok(luego.peligros[0].max>estimar({...gogoat,objeto:""},magcargo,tierra,false,false).max);
  const especial={...tierra,especial:true};
  equal(estimar(gogoat,magcargo,especial,false,true).max,estimar({...gogoat,objeto:""},magcargo,especial,false,false).max);
});

test("inmunidad a Tierra, riesgo de Roca, Levitación, Rompemoldes y combate inverso",()=>{
  const c=evaluar(crobat,gogoat,false,true);
  equal(c.peligros[0].nombre,"Tumba Rocas");
  equal(c.peligros[0].efectividad,2);
  equal(c.peligros[1].max,0);
  ok(estimar(gogoat,crobat,tierra,true,true).max>0);
  const flota={...magcargo,habilidad:"Levitación"};
  equal(estimar(gogoat,flota,tierra,false,true).max,0);
  ok(estimar({...gogoat,habilidad:"Rompemoldes"},flota,tierra,false,true).max>0);
  const planes=estrategias([evaluar(magcargo,gogoat,false,true),c],[]);
  equal(planes.length,3);
  equal(planes[0].orden[0].aliado,crobat);
});

test("acepta equipos antiguos, rechaza objetos inválidos y recalcula la habilidad tras evolucionar",()=>{
  const slot={name:"Krabby",types:["water"],isFake:false,moves:Array.from({length:4},()=>({name:"",category:"Physical" as const}))};
  ok(isValidSlot(slot));
  equal(isValidSlot({...slot,heldItem:42}),false);
  equal(isValidSlot({...slot,activeAbility:[]}),false);
  const equipado={...slot,heldItem:"Vidasfera",abilities:["Caparazón"],hiddenAbility:"Brutalidad",activeAbility:"Brutalidad"};
  equal(habilidadActiva(equipado),"Brutalidad");
  equal(habilidadActiva({...equipado,abilities:["A","B"],hiddenAbility:null}),null);
  equal(habilidadActiva({...equipado,abilities:["A"],hiddenAbility:null}),"A");
  equal(normalizarEquipo(Array(6).fill(equipado))?.[0].heldItem,"Vidasfera");
});

test("Acróbata aprovecha dejar el hueco de objeto libre y no duplica el daño con un objeto equipado",()=>{
  const ataque: Ataque = {...roca,nombre:"Acróbata",tipo:"flying",potencia:55};
  const con = estimar({...crobat,objeto:"Restos"},gogoat,ataque,false,true);
  const sin = estimar(crobat,gogoat,ataque,false,true);
  ok(Math.abs(sin.max - 2*con.max)<=1);
  equal(estimar({...crobat,objeto:"Ninguno"},gogoat,ataque,false,true).min,sin.min);
});

test("la estrategia conservadora prioriza reducir el peor golpe aunque pierda potencia",()=>{
  const seguro=evaluar({...crobat,stats:{...stats,DEF:180}},gogoat,false,true);
  const rapido=evaluar({...crobat,ataques:[{...roca,tipo:"flying",potencia:120}],stats:{...stats,SPE:190}},gogoat,false,true);
  const planes=estrategias([rapido,seguro],[]);
  equal(planes[0].orden[0],seguro);
  equal(planes[2].orden[0],rapido);
});

test("al terminar Acometida se mantiene la bajada de Ataque por Intimidación durante el mismo cruce",()=>{
  const gyarados: Combatiente={...crobat,tipos:["water","flying"],habilidad:"Intimidación"};
  const turno1=estimar(gogoat,gyarados,roca,false,true);
  const turno2=estimar(gogoat,gyarados,roca,false,false);
  ok(turno2.max<turno1.max);
  ok(turno2.max<estimar(gogoat,{...gyarados,habilidad:""},roca,false,false).max);
});

import { esDoble, planesDobles } from "../components/guia/dobles";
test("Dobles distingue la fase individual de Alca y reconoce a Loto",()=>{
  equal(esDoble({nombre:"Loto",notas:"Al ser combate doble conviene repartir",equipo:[]}),true);
  equal(esDoble({nombre:"Alca",notas:"Primera fase (individual). Después combate doble.",equipo:[]}),false);
});
test("Terremoto en dobles alcanza ambos rivales, respeta la inmunidad y Protección",()=>{
  const atacante={...magcargo,ataques:[{...tierra,codigo:"EARTHQUAKE",nombre:"Terremoto"}]};
  const rivales=[gogoat,magcargo];
  const a=planesDobles([atacante,crobat],rivales,false,true)[0];
  equal(a.turnos[0].objetivo,-1);
  ok(a.turnos[0].dano.every(x=>x>0));
  equal(a.fuego[1],0);
  const b=planesDobles([atacante,{...magcargo,otros:["Protección"]}],rivales,false,true);
  ok(b.some(p=>p.fuego[1]>0));
  ok(b.some(p=>p.turnos[1].nombre==="Protección" && p.riesgo[1]===0));
});

import { aperturaIndividual } from "../components/guia/aperturas";
test("Primer turno individual respeta el objeto y el tipo de la amenaza",()=>{
  const rival={...gogoat,habilidad:"",ataques:[roca]};
  const a={...crobat,stats:{...stats,SPE:150},otros:["Pantalla Luz","Reflejo"]};
  const elegir=(mon:Combatiente)=>aperturaIndividual(evaluar(mon,rival,false,true),rival,true)?.nombre;
  equal(elegir(a),"Reflejo");
  equal(elegir({...a,objeto:"Chaleco Asalto"}),undefined);
  equal(elegir({...a,otros:["Protección"],ps:1}),"Protección");
  equal(elegir({...a,stats:{...stats,SPE:70},otros:["Viento Afín"]}),"Viento Afín");
});
test("En dobles una pantalla solo mitiga golpes que llegan tras activarla",()=>{
  const apoyo={...crobat,ataques:[],otros:["Reflejo"],stats:{...stats,SPE:150}};
  const rival={...gogoat,habilidad:"",ataques:[roca]};
  const planes=(spe:number)=>planesDobles([{...apoyo,stats:{...stats,SPE:spe}},magcargo],[rival,rival],false,true);
  ok(planes(150).some(p=>p.estilo==="Apoyar y atacar"));
  equal(planes(20).length,0);
});

test("Pyroar contra los dos Ariados de Wolfram: sin terreno no hay bono Normal",()=>{
  const estruendo:Ataque={nombre:"Estruendo",codigo:"BOOMBURST",tipo:"normal",especial:true,potencia:140,precision:100};
  const fuego:Ataque={...estruendo,nombre:"Lanzallamas",codigo:"FLAMETHROWER",tipo:"fire",potencia:90};
  const pyroar:Combatiente={nombre:"Pyroar",nivel:52,tipos:["fire","normal"],habilidad:"Intimidación",objeto:"",
    stats:{HP:86,ATK:68,DEF:72,"SP.ATK":115,"SP.DEF":66,SPE:106},ataques:[estruendo,fuego],otros:[]};
  const ariados:Combatiente={nombre:"Ariados",nivel:51,tipos:["bug","poison"],habilidad:"Enjambre",objeto:"Flecha Venenosa",
    stats:{HP:80,ATK:110,DEF:70,"SP.ATK":60,"SP.DEF":70,SPE:70},ataques:[],otros:[]};
  for(const terreno of [undefined,"normal"] as const){
    const [primero,segundo]=evaluar({...pyroar,terreno},ariados,false,true).ataques;
    equal(primero.nombre,"Lanzallamas");
    equal(segundo.min,76);
    equal(segundo.max,118);
    ok(!segundo.efectos.some(e=>e.startsWith("Terreno")));
  }
  const novarte={...ariados,nivel:32,objeto:"Baya Caoca"};
  const joven={...pyroar,nivel:33};
  equal(evaluar(joven,novarte,false,true).ataques[0].nombre,"Estruendo");
  equal(evaluar(joven,{...novarte,consumido:true},false,true).ataques[0].nombre,"Lanzallamas");
  equal(evaluar({...joven,habilidad:"Nerviosismo"},novarte,false,true).ataques[0].nombre,"Lanzallamas");
});

test("Alto Mando I de Z 2.19 conserva los objetos y la inmunidad de Gengar",()=>{
  const zonas: Zone[]=JSON.parse(readFileSync("data-src/pokemon_z_guia.json","utf8"));
  const rivales=zonas.flatMap(z=>z.entrenadores).filter(t=>t.secuencia==="Alto Mando I");
  const equipo=rivales.flatMap(t=>t.equipo);
  equal(equipo.find(m=>m.especie==="Haxorus")?.objeto,"Nudillo Púas");
  const mon=equipo.find(m=>m.especie==="Gengar")!;
  equal(mon.objeto,"Globo Helio");
  const gengar: Combatiente={...crobat,nombre:"Gengar",nivel:58,tipos:["ghost","poison"],habilidad:mon.habilidad ?? "",objeto:mon.objeto ?? ""};
  equal(estimar(gogoat,gengar,tierra,false,false).max,0);
  ok(estimar(gogoat,{...gengar,objeto:""},tierra,false,false).max>0);
});
