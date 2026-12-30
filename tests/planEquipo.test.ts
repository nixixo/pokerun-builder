import {test} from "node:test";
import {equal,ok} from "node:assert/strict";
import { defensa } from "../components/shared/combate/equipo";
import {perfil,optimizar,balance} from "../components/guia/planEquipo";
import type {Slot} from "../components/team-builder/types";
const mon={name:"Prueba",types:["electric"],moves:[],abilities:["Levitación"]} as unknown as Slot;
test("el análisis Z distingue los efectos defensivos de habilidad y objeto",()=>{
  equal(defensa(mon,"ground"),0);
  equal(defensa({...mon,heldItem:"Bola Férrea"},"ground"),2);
  equal(defensa({...mon,abilities:null,heldItem:"Globo Helio"},"ground"),0);
  equal(defensa({...mon,abilities:["Sebo"]},"fire"),.5);
  equal(defensa({...mon,abilities:null},"ground"),2);
});
test("el optimizador conserva favoritos y no cuenta respuestas duplicadas",()=>{
  const p=perfil(mon,[[{tipos:["water"],ataques:["ground"],inverso:false,habilidad:"",objeto:""}]]);
  equal(balance([p,p]).total,1);
  const indices=optimizar(Array(9).fill(p),[8,6]);
  equal(new Set(indices).size,6);
  ok(indices.includes(8) && indices.includes(6));
});

test("una cobertura de acero débil no desplaza a un atacante de acero fiable",()=>{
  const opcion=(atk:number,tipo:string)=>perfil({...mon,types:[tipo],
    stats:{HP:70,ATK:atk,DEF:70,"SP.ATK":70,"SP.DEF":70,SPE:70},
    moves:[{name:"Cola Férrea",category:"Physical",type:"steel",power:100,accuracy:75}]
  },[[{tipos:["fairy"],ataques:["fairy"],inverso:false,habilidad:"",objeto:""}]]);
  equal(optimizar([opcion(40,"electric"),opcion(130,"steel")],[])[0],1);
});

import { disponibles, preparar } from "../components/guia/prepararEquipo";
import type { MoveEntry } from "../components/guia/useMoveTypes";
import type { Combatiente, Ataque } from "../components/guia/estrategia";
import { readFileSync } from "node:fs";
const datos = (archivo:string)=>JSON.parse(readFileSync("data-src/"+archivo+".json","utf8"));
test("Gastly aprende Bola Sombra al 29 o con MT30, y solo admite MT compatibles marcadas",()=>{
  const registro=datos("pokemon_z_completo").find((p:{id:number})=>p.id===92);
  const movimientos:MoveEntry[]=datos("moves_z_completo");
  const catalogo=new Map(movimientos.map(m=>[m.internalName,m]));
  const mts=new Map([["SHADOWBALL","MT30"],["ICEBEAM","MT13"]]);
  const buscar=(nivel:number,marcadas=new Map<string,string>())=>disponibles(registro,nivel,marcadas,catalogo,[]);
  equal(buscar(28).some(o=>o.movimiento.name==="Bola Sombra"),false);
  equal(buscar(28,mts).find(o=>o.movimiento.name==="Bola Sombra")?.origen,"MT30");
  equal(buscar(29,mts).filter(o=>o.movimiento.name==="Bola Sombra").length,1);
  equal(buscar(29,mts).find(o=>o.movimiento.name==="Bola Sombra")?.origen,"Nv. 29");
  equal(buscar(29,mts).some(o=>o.origen==="MT13"),false);
});
test("Reemplaza un ataque para cubrir al rival sin ignorar Levitación ni modificar la ficha",()=>{
  const ataque:Ataque={nombre:"Placaje",tipo:"normal",potencia:40,precision:100,especial:false};
  const mon:Combatiente={nombre:"Prueba",nivel:30,stats:{HP:80,ATK:80,DEF:80,"SP.ATK":80,"SP.DEF":80,SPE:80},
    tipos:["electric"],habilidad:"",objeto:"",ataques:[ataque],otros:["A","B","C"]};
  const prueba=(habilidad:string)=>preparar(mon,[{...mon,habilidad}],
    [{movimiento:{name:"Terremoto",category:"Physical"},origen:"MT26"}],false,true,
    ()=>({ataques:[{...ataque,tipo:"ground",nombre:"Terremoto",potencia:100}]}));
  equal(prueba("").retirados[0],"Placaje");
  equal(prueba("Levitación").elegidos.length,0);
  equal(mon.ataques[0].nombre,"Placaje");
});
test("El filtro de objetos incluye el Casco Dentado y otros equipables de combate",()=>{
  const utiles=datos("items_combat_useful");
  for(const id of [66,67,71,72,73,530]) ok(utiles[id]);
});

import { evaluar } from "../components/guia/estrategia";
import { puntuarCruce } from "../components/guia/planEquipo";
test("las entradas valoran inmunidades reales y los golpes que rompen Levitación",()=>{
  const stats={HP:80,ATK:100,DEF:80,"SP.ATK":80,"SP.DEF":80,SPE:90};
  const ataque:Ataque={nombre:"Terremoto",tipo:"ground",especial:false,potencia:100,precision:100};
  const a:Combatiente={nombre:"A",stats,nivel:40,tipos:["electric"],habilidad:"Levitación",objeto:"",ataques:[ataque],otros:[]};
  const medir=(habilidad:string)=>{
    const r:Combatiente={...a,nombre:"B",habilidad,tipos:["fire"]};
    return puntuarCruce(evaluar(a,r,false,true),r);
  };
  equal(medir("").defensas[0],1);
  ok(medir("Rompemoldes").defensas[0]<1);
  ok(medir("").puntos>medir("Rompemoldes").puntos);
});
test("seis buenos resultados repetidos no desplazan al único que cubre al segundo rival",()=>{
  const p=perfil(mon,[]);
  const repetido={...p,calidad:[100,5],duelos:[[true,false]]};
  const especialista={...p,calidad:[10,83],duelos:[[false,true]]};
  ok(optimizar([...Array(8).fill(repetido),especialista],[]).includes(8));
});

import { buscarRefuerzo } from "../components/guia/planEquipo";
test("El refuerzo suma una respuesta sin quitar la única defensa de otro cruce",()=>{
  const base=perfil(mon,[]);
  const lista=[[90,0],[10,70],[10,5],[20,4],[15,5],[10,0],[82,0]].map(calidad=>({
    ...base,calidad,duelos:[calidad.map(n=>n>=50)]
  }));
  const ids=[0,1,2,3,4,5];
  const refuerzo=buscarRefuerzo(lista,ids,0)!;
  equal(refuerzo.entra,6);
  ok(refuerzo.equipo.includes(0) && refuerzo.equipo.includes(1));
  equal(refuerzo.sinRespuesta.length,0);
  equal(new Set(refuerzo.equipo).size,6);
  equal(buscarRefuerzo(lista,ids,1),null);
  equal(buscarRefuerzo(lista.slice(0,6),ids,0),null);
  const forzado=buscarRefuerzo(lista,ids,0,[2,3,4,5])!;
  equal(forzado.sale,1);
  equal(forzado.sinRespuesta[0],1);
});
