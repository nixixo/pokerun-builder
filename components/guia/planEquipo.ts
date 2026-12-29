import type { Slot } from "../team-builder/types";
import { habilidadActiva } from "../shared/equipamiento";
import { defensa, tipos, tipoMovimientoZ } from "@/components/shared/combate/equipo";
import { ventaja } from "@/components/shared/combate/defensa";
import { ALL_TYPES, getEffectiveness, type PokeType } from "@/components/shared/combate/typeChart";

export type Objetivo={tipos:PokeType[], ataques:PokeType[], inverso:boolean, habilidad:string, objeto:string};
export function ataquesDe(s: Slot) {
  const ataques=s.moves.flatMap(m=>{
    const t = tipoMovimientoZ(s, m);
    return m.name && m.category !== "Status" && t ? [t] : [];
  });
  return [...new Set(ataques)];
}

export function perfil(s:Slot, combates:Objetivo[][]) {
  const ataques = ataquesDe(s);
  const ofensiva=ataques.length ? ataques : tipos(s);
  return {
    estimado: !ataques.length,
    recibe: ALL_TYPES.map(t=>defensa(s,t)),
    cubre: ALL_TYPES.map(t=>ofensiva.some(a=>getEffectiveness(a,[t])>1)),
    duelos: combates.map(equipo=>equipo.map(r=>{
      const golpe = ofensiva.some(t => ventaja(t, r, r.inverso, habilidadActiva(s)));
      const riesgo = r.ataques.some(t => defensa(s, t, r.inverso, r.habilidad) > 1);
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
