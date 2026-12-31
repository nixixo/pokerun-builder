import type { Cruce, Combatiente } from "./estrategia";
import type { Slot } from "../team-builder/types";
import { habilidadActiva } from "../shared/equipamiento";
import { defensa, tipos, tipoMovimientoEquipo } from "@/components/shared/combate/equipo";
import { ventaja } from "@/components/shared/combate/defensa";
import { ALL_TYPES, getEffectiveness, type PokeType } from "@/components/shared/combate/typeChart";

export type Objetivo={tipos:PokeType[], ataques:PokeType[], inverso:boolean, habilidad:string, objeto:string};
export function ataquesDe(s: Slot) {
  const ataques=s.moves.flatMap(m=>{
    const t = tipoMovimientoEquipo(s, m);
    return m.name && m.category !== "Status" && t ? [t] : [];
  });
  return [...new Set(ataques)];
}

function basePerfil(s:Slot,ofensiva:PokeType[],estimado:boolean,inverso=false){
  return {
    estimado,
    recibe: ALL_TYPES.map(t=>defensa(s,t,inverso)),
    cubre: ALL_TYPES.map(t=>ofensiva.some(a=>inverso ? getEffectiveness(a,[t])<1 : getEffectiveness(a,[t])>1)),
  };
}

export function perfilSimulado(slot:Slot,cruces:Cruce[],rivales:Combatiente[],inverso:boolean){
  const evaluaciones=cruces.map((c,j)=>puntuarCruce(c,rivales[j]));
  const ofensiva=[...new Set(cruces.flatMap(c=>c.ataques.map(m=>m.tipo)))];
  return {
    ...basePerfil(slot,ofensiva,!ofensiva.length,inverso),
    cruces:evaluaciones,calidad:evaluaciones.map(e=>e.puntos),
    duelos:[evaluaciones.map(e=>e.favorable)]
  };
}

export function perfil(s:Slot, combates:Objetivo[][]) {
  const ataques = ataquesDe(s);
  const ofensiva=ataques.length ? ataques : tipos(s);
  // Índice relativo para ordenar opciones, no es una predicción de daño.
  const calidad = combates.flat().map(r=>{
    const resiste = r.ataques.map(t=>defensa(s,t,r.inverso,r.habilidad));
    const riesgo = resiste.some(n=>n>1);
    const potencia = Math.max(0,...s.moves.map(m=>{
      const t = tipoMovimientoEquipo(s,m);
      if (!m.name || !t || m.category==="Status" || !ventaja(t,r,r.inverso,habilidadActiva(s))) return 0;
      const ataque = m.category==="Physical" ? s.stats?.ATK : s.stats?.["SP.ATK"];
      const precision = (m.accuracy || 100)/100;
      return Math.min(120,m.power || 65)*precision*(ataque ?? 75)/100*(s.types.includes(t)?1.5:1);
    }));
    return potencia*(riesgo ? 0.25 : 1) + resiste.filter(n=>n<1).length*8;
  });
  return {
    calidad,
    ...basePerfil(s,ofensiva,!ataques.length),
    duelos: combates.map(equipo=>equipo.map(r=>{
      const golpe = ofensiva.some(t => ventaja(t, r, r.inverso, habilidadActiva(s)));
      const riesgo = r.ataques.some(t => defensa(s, t, r.inverso, r.habilidad) > 1);
      return golpe && !riesgo;
    })),
  };
}
// Índice de 0 a 100 para comparar enfrentamientos. No expresa probabilidad.
export function puntuarCruce(c:Cruce, r:Combatiente) {
  const vida=c.aliado.ps ?? 100;
  const amenaza=c.peligros[0];
  const ataque=c.ataques.find(a=>a.efectividad>0);
  const rapido=c.velocidadRelativa>0;
  const remate=!!ataque && rapido && ataque.precision>=100 && ataque.min>=(r.ps ?? 100);
  const riesgo=amenaza ? amenaza.max/vida : null;
  const aguanta=riesgo!==null && riesgo<1 && !amenaza.ko;
  const potencia=ataque ? Math.min(100,Math.max(0,ataque.valor-ataque.coste*.5)) : 0;
  const margen=riesgo===null ? .3 : Math.max(0,1-riesgo);
  // Sobrevivir es especialmente importante si el rival se mueve primero.
  const expuesto=!remate && !aguanta && amenaza;
  const puntos=Math.round(Math.min(100,
    potencia*.55*(expuesto?(rapido ? .7 : .25):1) + margen*30 +
    (remate?38:ataque && rapido?10:0) + (aguanta && ataque?5:0)));
  const defensas=r.ataques.map(m=>{
    const g=c.peligros.find(a=>a.nombre===m.nombre);
    return g && !g.ko ? Math.max(0,1-g.max/vida) : 0;
  });
  return {puntos,defensas,ataque,amenaza,aguanta,remate,
    favorable:remate || (aguanta && potencia>=35 && puntos>=50)};
}

export type Perfil=ReturnType<typeof perfil> & { cruces?:ReturnType<typeof puntuarCruce>[] };
export function balance(equipo:Perfil[]){
  const debiles=ALL_TYPES.map((_,i)=>equipo.filter(p=>p.recibe[i]>1).length);
  const riesgos=debiles.reduce((n,d)=>n+Math.max(0,d-1),0);
  const defensas=ALL_TYPES.filter((_,i)=>equipo.some(p=>p.recibe[i]<1)).length;
  const cobertura=ALL_TYPES.filter((_,i)=>equipo.some(p=>p.cubre[i])).length;
  const respuestas=equipo[0]?.duelos.map((e,i)=>e.filter((_,j)=>equipo.some(p=>p.duelos[i][j])).length) ?? [];
  const total=respuestas.reduce((a,b)=>a+b,0);
  return {riesgos,defensas,cobertura,respuestas,total,puntos:2*(defensas+cobertura-riesgos)+total};
}

// Cada rival necesita una respuesta principal y un relevo. También valoramos
// cubrir ataques concretos, aunque la mejor entrada no sea el mejor atacante.
export function valorEquipo(grupo:Perfil[]){
  if(!grupo.length) return 0;
  const b=balance(grupo);
  const resultados=grupo[0].calidad.map((_,j)=>{
    const [primero=0,segundo=0]=grupo.map(p=>p.calidad[j]).sort((a,b)=>b-a);
    const ataques=grupo[0].cruces?.[j].defensas ?? [];
    const defensa=ataques.reduce((s,_,k)=>s+Math.max(...grupo.map(p=>p.cruces?.[j].defensas[k] ?? 0)),0);
    return primero + segundo*.35 + 25*defensa/Math.max(1,ataques.length);
  });
  const minimo=resultados.length ? Math.min(...resultados) : 0;
  const profundidad=grupo.reduce((s,p)=>s+p.calidad.reduce((a,n)=>a+n,0)/Math.max(1,p.calidad.length),0);
  return resultados.reduce((a,n)=>a+n,0)+minimo*.6+b.total*20+b.puntos*.6+profundidad*.18;
}

export function optimizar(perfiles:Perfil[], fijos:number[]){
  const elegidos=[...fijos];
  const valor=(ids:number[])=>valorEquipo(ids.map(i=>perfiles[i]));
  while(elegidos.length<Math.min(6,perfiles.length)){
    let mejor=-1, max=-Infinity;
    for(let i=0;i<perfiles.length;i++){
      if(elegidos.includes(i)) continue;
      const puntos=valor([...elegidos,i]);
      if(puntos>max){max=puntos;mejor=i;}
    }
    elegidos.push(mejor);
  }
  // Revisar sustituciones una vez formado el equipo para evitar que la
  // primera elección deje un hueco que luego sea difícil de compensar.
  for(let vuelta=0;vuelta<3;vuelta++){
    let max=valor(elegidos), cambio=-1, nuevo=-1;
    for(let j=fijos.length;j<elegidos.length;j++){
      for(let i=0;i<perfiles.length;i++){
        if(elegidos.includes(i)) continue;
        const prueba=[...elegidos];
        prueba[j]=i;
        const puntos=valor(prueba);
        if(puntos>max+.001){max=puntos;cambio=j;nuevo=i;}
      }
    }
    if(cambio<0) break;
    elegidos[cambio]=nuevo;
  }
  return elegidos;
}

export type Refuerzo = {
  rival:number; principal:number; entra:number; sale:number; equipo:number[]; sinRespuesta:number[];
};

// Cambiar una sola pieza, conservando al mejor del cruce, las respuestas
// favorables y las parejas que el usuario ya pidió mantener.
export function buscarRefuerzo(perfiles:Perfil[], equipo:number[], rival:number, protegidos:number[]=[]):Refuerzo|null {
  if(equipo.length<6 || perfiles.length<=equipo.length) return null;
  const calidad=(i:number)=>perfiles[i].calidad[rival];
  const favorable=(i:number,j:number)=>perfiles[i].duelos[0][j];
  const principal=equipo.reduce((a,b)=>calidad(a)>=calidad(b)?a:b);
  const cubiertos=perfiles[principal].calidad.map((_,j)=>equipo.some(i=>favorable(i,j)));
  let mejor:Refuerzo|null=null;
  let max=-Infinity;
  for(let entra=0;entra<perfiles.length;entra++){
    if(equipo.includes(entra) || !favorable(entra,rival)) continue;
    for(const sale of equipo){
      if(sale===principal || favorable(sale,rival) || protegidos.includes(sale)) continue;
      const nuevo=equipo.map(i=>i===sale?entra:i);
      const sinRespuesta=cubiertos.flatMap((antes,j)=>antes && !nuevo.some(i=>favorable(i,j))?[j]:[]);
      const puntos=valorEquipo(nuevo.map(i=>perfiles[i]))+2*calidad(entra);
      if(!mejor || sinRespuesta.length<mejor.sinRespuesta.length ||
        (sinRespuesta.length===mejor.sinRespuesta.length && puntos>max)){
        mejor={rival,principal,entra,sale,equipo:nuevo,sinRespuesta};
        max=puntos;
      }
    }
  }
  return mejor;
}
