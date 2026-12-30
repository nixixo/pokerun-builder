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
  // Índice relativo para ordenar opciones, no es una predicción de daño.
  const calidad = combates.flat().map(r=>{
    const resiste = r.ataques.map(t=>defensa(s,t,r.inverso,r.habilidad));
    const riesgo = resiste.some(n=>n>1);
    const potencia = Math.max(0,...s.moves.map(m=>{
      const t = tipoMovimientoZ(s,m);
      if (!m.name || !t || m.category==="Status" || !ventaja(t,r,r.inverso,habilidadActiva(s))) return 0;
      const ataque = m.category==="Physical" ? s.stats?.ATK : s.stats?.["SP.ATK"];
      const precision = (m.accuracy || 100)/100;
      return Math.min(120,m.power || 65)*precision*(ataque ?? 75)/100*(s.types.includes(t)?1.5:1);
    }));
    return potencia*(riesgo ? 0.25 : 1) + resiste.filter(n=>n<1).length*8;
  });
  return {
    calidad,
    fuerza: s.stats ? Object.values(s.stats).reduce((total,n)=>total+n,0) : 400,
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
      // Priorizar respuestas nuevas contra este rival antes de la cobertura general.
      const grupo = [...elegidos,i].map(j=>perfiles[j]);
      const b = balance(grupo);
      const p = perfiles[i];
      const aporte = p.calidad.reduce((s,n)=>s+n,0) / Math.max(1,p.calidad.length);
      const puntos = b.total*30 + aporte/3 + b.puntos/2 + p.fuerza/10 - (p.estimado ? 3 : 0);
      if(puntos>max){max=puntos;mejor=i;}
    }
    elegidos.push(mejor);
  }
  return elegidos;
}
