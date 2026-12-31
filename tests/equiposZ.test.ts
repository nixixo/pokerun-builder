import {test} from "node:test";
import {equal,ok,deepEqual} from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {Zone} from "../components/guia/types";
import {ajustarF3} from "../components/guia/regenteF3";
import {velocidad,type Combatiente} from "../components/guia/estrategia";

const zonas:Zone[]=JSON.parse(readFileSync("data-src/pokemon_z_guia.json","utf8"));
const importantes=zonas.flatMap(z=>z.entrenadores).filter(t=>t.tipo==="importante");
const mons=importantes.flatMap(t=>t.equipo);

test("Z 2.19 distingue la tabla de entrenadores del jefe salvaje",()=>{
  deepEqual(importantes.filter(t=>t.equipo_fuente!=="Pokémon Z v2.19").map(t=>t.nombre),["Furfrou Boss"]);
  for(const m of mons.filter(m=>m.especie!=="Furfrou")){
    ok(m.ivNormal!=null && m.ivNormal>=0 && m.ivNormal<=31);
    ok(m.naturaleza);
  }
  for(const [especie,nivel,objeto] of [
    ["Wigglytuff","46","Gafas Especiales"],["Tentacruel","53","Cinta Experto"],
    ["Tentacruel","99","Vidasfera"],["Garchomp","60","Ninguno"],["Darkrai","66","Cinta Experto"],
    ["Dachsbun","98","Casco Dentado"],["Ditto","99","Pañuelo Elección"],["Spectrier","100","Banda Focus"],
    ["Chi-Yu","71","Vidasfera"],["Aurorus","80","Banda Focus"],["Honchkrow","88","Periscopio"]
  ]) ok(mons.some(m=>m.especie===especie && m.nivel===nivel && m.objeto===objeto),especie);
});

test("F3 cambia IV y habilidad según interruptores sin modificar la guía",()=>{
  for (const [nivel,iv,h] of [["1",18,"Rastro"],["2",24,"Descarga"],["0",12,"Rastro"]] as const){
    const equipo=ajustarF3(zonas,nivel).flatMap(z=>z.entrenadores).find(t=>t.nombre==="Regente F3")!.equipo;
    ok(equipo.every(m=>m.ivNormal===iv));
    equal(equipo.find(m=>m.especie==="Porygon Z")?.habilidad,h);
  }
});

test("velocidad con IV y EV normales, naturaleza fija, variable y perfil medio",()=>{
  const m:Combatiente={nombre:"Prueba",nivel:50,stats:{HP:80,ATK:80,DEF:80,SPE:100,"SP.ATK":80,"SP.DEF":80},tipos:["normal"],ataques:[],otros:[],habilidad:"",objeto:""};
  equal(velocidad(m,m,false),112);
  for (const [naturaleza,v] of [["Variable",127],["Miedosa",139],["Mansa",114]] as const)
    equal(velocidad({...m,ivNormal:27,naturaleza},m,false),v);
});
