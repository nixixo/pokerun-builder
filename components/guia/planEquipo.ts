import type { Slot } from "../team-builder/types";
import { habilidadActiva } from "../shared/equipamiento";
import { conversion, canon, inmunidad, bayas } from "./efectos";
import { ALL_TYPES, getEffectiveness, type PokeType } from "./typeChart";

export function tipos(s: Slot) {
  return s.types.filter((t): t is PokeType => ALL_TYPES.includes(t as PokeType));
}

// Golpe de tipo conocido, sin suponer contacto, categoría, clima ni PS.
export function defensa(s: Slot, t: PokeType, inverso=false, rompe=false) {
  const h=rompe ? "" : canon(habilidadActiva(s) ?? "");
  const item=canon(s.heldItem ?? "");
  const suelo=t==="ground" && item==="bola ferrea";
  let m=getEffectiveness(t,tipos(s).filter(x=>!suelo || x!=="flying"),inverso);
  if ((!suelo && inmunidad[h]===t) || (t==="ground" && item==="globo helio") || (h==="superguarda" && m<=1)) return 0;
  if ((h==="sebo" && t==="ice") || (["sebo","ignifugo","pompa"].includes(h) && t==="fire")) m*=.5;
  if (h==="piel seca" && t==="fire") m*=1.25;
  if (h==="peluche" && t==="fire") m*=2;
  if (bayas[item]===t && (m>1 || t==="normal")) m*=.5;
  return m;
}

export function tipoOfensivo(s:Slot,t:PokeType){
  return t==="normal" ? conversion[canon(habilidadActiva(s) ?? "")] ?? t : t;
}

export type Objetivo={tipos:PokeType[], ataques:PokeType[], inverso:boolean, habilidad:string, objeto:string};
export function perfil(s:Slot, combates:Objetivo[][]) {
  const ataques=s.moves.flatMap(m=>{
    const t=m.hiddenPowerType || m.type;
    return m.name && m.category!=="Status" && ALL_TYPES.includes(t as PokeType) ? [tipoOfensivo(s,t as PokeType)] : [];
  });
  const ofensiva=ataques.length ? ataques : tipos(s);
  return {
    estimado: !ataques.length,
    recibe: ALL_TYPES.map(t=>defensa(s,t)),
    cubre: ALL_TYPES.map(t=>ofensiva.some(a=>getEffectiveness(a,[t])>1)),
    duelos: combates.map(equipo=>equipo.map(r=>{
      const golpe=ofensiva.some(t=>getEffectiveness(t,r.tipos,r.inverso)>1 &&
        (canon(habilidadActiva(s)??"")==="rompemoldes" || inmunidad[canon(r.habilidad)]!==t) && !(t==="ground" && canon(r.objeto)==="globo helio"));
      const riesgo=r.ataques.some(t=>defensa(s,t,r.inverso,canon(r.habilidad)==="rompemoldes")>1);
      return golpe && !riesgo;
    })),
  };
}
export type Perfil=ReturnType<typeof perfil>;
export function balance(equipo:Perfil[]){
  const debiles=ALL_TYPES.map((_,i)=>equipo.filter(p=>p.recibe[i]>1).length);
  const riesgos=debiles.reduce((n,d)=>n+Math.max(0,d-1),0);
  const defensas=ALL_TYPES.filter((_,i)=>equipo.some(p=>p.recibe[i]<1)).length;
  const cobertura=ALL_TYPES.filter((_,i)=>equipo.some(p=>p.cubre[i])).length;
  const respuestas=equipo[0]?.duelos.map((e,i)=>e.filter((_,j)=>equipo.some(p=>p.duelos[i][j])).length) ?? [];
  const total=respuestas.reduce((a,b)=>a+b,0);
  return {riesgos,defensas,cobertura,respuestas,total,puntos:2*(defensas+cobertura-riesgos)+total};
}

// Construcción voraz. Conserva cada favorito en su puesto original.
export function optimizar(perfiles:Perfil[], fijos:number[]){
  const elegidos=[...fijos];
  while(elegidos.length<Math.min(6,perfiles.length)){
    let mejor=-1, max=-Infinity;
    for(let i=0;i<perfiles.length;i++){
      if(elegidos.includes(i)) continue;
      const {puntos}=balance([...elegidos,i].map(j=>perfiles[j]));
      if(puntos>max){max=puntos;mejor=i;}
    }
    elegidos.push(mejor);
  }
  return elegidos;
}
