import { canon } from "../shared/combate/efectos";
import { velocidad, type Combatiente, type Cruce } from "./estrategia";

export function apoyos(mon:Combatiente) {
  if(!mon.consumido && ["chaleco asalto","coraza asalto"].includes(canon(mon.objeto))) return [];
  return mon.otros.map(nombre=>({nombre,clave:canon(nombre)}));
}

export function protege(clave:string){
  return ["proteccion","deteccion","barrera espinosa","protect","protec"].includes(clave);
}

export function cubrePantalla(clave:string, especial:boolean, codigo?:string) {
  if(["BRICKBREAK","PSYCHICFANGS","RAGINGBULL"].includes(codigo ?? "")) return false;
  return especial ? ["pantalla luz","pantalla de luz"].includes(clave) : clave==="reflejo";
}

export function ganaVelocidad(a:Combatiente,r:Combatiente,entrada:boolean){
  const propia=velocidad(a,r,entrada), rival=velocidad(r,a,entrada);
  return propia<=rival && propia*2>rival;
}

export function aperturaIndividual(c:Cruce,r:Combatiente,entrada:boolean){
  const a=c.aliado, golpe=c.ataques[0], peligro=c.peligros[0];
  const vida=a.ps ?? 100;
  if(golpe?.min>=(r.ps ?? 100) && golpe.precision>=100 && c.velocidadRelativa>0)
    return {nombre:golpe.nombre,motivo:"El daño estimado apunta a un KO si atacas primero. La prioridad o la protección pueden impedirlo."};
  if(!peligro?.max) return;
  const opciones=apoyos(a);
  const escudo=opciones.find(o=>protege(o.clave));
  const impulso=canon(r.habilidad)==="acometida";
  if(entrada && escudo && (impulso || peligro.max>=vida*.65))
    return {nombre:escudo.nombre,motivo:impulso?"Deja pasar el impulso inicial de Acometida.":"Puedes ver si usa "+peligro.nombre+" sin recibir ese golpe. Cuidado si aprovecha para potenciarse."};
  for(const o of opciones){
    if(c.velocidadRelativa<=0 || !cubrePantalla(o.clave,peligro.especial,peligro.codigo)) continue;
    const max=Math.max(...c.peligros.map(m=>m.max*(cubrePantalla(o.clave,m.especial,m.codigo)?.5:1)));
    if(max<vida && max<peligro.max*.85) return {nombre:o.nombre,motivo:"Antes de "+peligro.nombre+", reduce el peor golpe estimado del "+Math.ceil(peligro.max)+" % al "+Math.ceil(max)+" % de PS."};
  }
  if(peligro.max>=vida) return;
  const viento=opciones.find(o=>o.clave==="viento afin");
  if(viento && ganaVelocidad(a,r,entrada)) return {nombre:viento.nombre,motivo:"Puedes aguantar "+peligro.nombre+" y ganar la ventaja de velocidad frente a "+r.nombre+"."};
  if(peligro.max<vida*.4){
    const mejora=opciones.find(o=>c.ataques.some(m=>m.efectividad && (m.especial
      ? ["maquinacion","paz mental"].includes(o.clave)
      : ["danza espada","danza dragon"].includes(o.clave))));
    if(mejora) return {nombre:mejora.nombre,motivo:"El peor golpe ronda el "+Math.ceil(peligro.max)+" % de PS. Puedes aprovechar para potenciarte."};
  }
}
