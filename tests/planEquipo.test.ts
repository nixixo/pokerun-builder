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
