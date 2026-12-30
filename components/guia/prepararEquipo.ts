import type { Move } from "../team-builder/types";
import type { PokemonZEntry } from "../team-builder/types/pokemonZ";
import type { MoveEntry } from "./useMoveTypes";
import { estimar, evaluar, type Combatiente, type Ataque } from "./estrategia";
import { clave } from "../shared/normalizar";

export type Opcion = { movimiento: Move; origen: string };
export function disponibles(datos:Partial<PokemonZEntry>, nivel:number, mts:Map<string,string>,
  catalogo:Map<string,MoveEntry>, conocidos:Move[]) {
  const opciones = new Map<string,Opcion>();
  const usados = new Set(conocidos.flatMap(m=>[clave(m.name),clave(m.nameEs || "")]));
  function incluir(id:string, origen:string) {
    const m=catalogo.get(id);
    if (!m || m.basePower<=1 || !["Physical","Special"].includes(m.categoryEn) ||
      usados.has(clave(m.name)) || usados.has(clave(id)) || opciones.has(id)) return;
    opciones.set(id,{origen,movimiento:{name:m.name,type:m.typeApi,power:m.basePower,
      accuracy:m.accuracy,category:m.categoryEn==="Physical"?"Physical":"Special"}});
  }
  for(const m of datos.moves ?? []) if(m.level>0 && m.level<=nivel) incluir(m.move,"Nv. "+m.level);
  for(const id of datos.tmMoves ?? []) {
    const mt=mts.get(id);
    if(mt) incluir(id,mt);
  }
  return [...opciones.values()];
}

// Priorizar la mejora sobre la mejor respuesta ya disponible para cada rival.
export function preparar(mon:Combatiente, rivales:Combatiente[], opciones:Opcion[], inverso:boolean,
  entrada:boolean, clasificar:(lista:Move[])=>{ataques:Ataque[]}) {
  const valor=(m:Ataque,r:Combatiente)=>{
    const g=estimar(mon,r,m,inverso,entrada);
    return Math.max(0,g.valor-g.coste*0.4);
  };
  // Mantener movimientos de apoyo y sustituir un ataque solo si mejora el conjunto.
  const puntuar=(ataque:Ataque, opcion?:Opcion)=>({
    ataque, opcion, puntos:rivales.map(r=>valor(ataque,r))
  });
  const equipo=mon.ataques.map(a=>puntuar(a));
  const posibles=opciones.flatMap(o=>{
    const ataque=clasificar([o.movimiento]).ataques[0];
    return ataque ? [puntuar(ataque,o)] : [];
  });
  const total=(grupo:typeof equipo)=>rivales.reduce((s,_,j)=>
    s+Math.max(0,...grupo.map(m=>m.puntos[j])),0);
  const limite=4-mon.otros.length;
  while(posibles.length && limite>0){
    let mejor=total(equipo), indice=-1, puesto=-1;
    const inicio=equipo.length<limite ? equipo.length : 0;
    posibles.forEach((o,i)=>{
      for(let k=inicio;k<limite && k<=equipo.length;k++){
        const propuesta=[...equipo];
        propuesta[k]=o;
        const puntos=total(propuesta);
        if(puntos>mejor){ mejor=puntos; indice=i; puesto=k; }
      }
    });
    if(indice<0) break;
    equipo[puesto]=posibles.splice(indice,1)[0];
  }
  const elegidos=equipo.flatMap(m=>m.opcion ? [m.opcion] : []);
  const retirados=mon.ataques.filter(a=>!equipo.some(m=>m.ataque===a)).map(a=>a.nombre);
  const listo={...mon,ataques:equipo.map(m=>m.ataque)};
  const cruces=rivales.map(r=>evaluar(listo,r,inverso,entrada));
  return {elegidos,retirados,cruces};
}
