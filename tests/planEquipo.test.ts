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
