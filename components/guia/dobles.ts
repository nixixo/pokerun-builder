import { apoyos, cubrePantalla, ganaVelocidad, protege } from "./aperturas";
import { campoCompartido, estimar, velocidad, type Combatiente } from "./estrategia";
import type { ZoneTrainer } from "./types";

export function esDoble(t:ZoneTrainer) {
  const texto=t.nombre+" "+(t.notas ?? "");
  return !/primera fase.*\(individual\)/i.test(texto) && /(?:combate|batalla|pelea) doble\b|\b2\s*vs?\.?\s*2\b/i.test(texto);
}

// Alcance de los movimientos de área más comunes en Z.
const todos=new Set(["EARTHQUAKE","BULLDOZE","SURF","DISCHARGE","LAVAPLUME","BOOMBURST","SLUDGEWAVE","PETALBLIZZARD","PARABOLICCHARGE","BRUTALSWING","EXPLOSION","SELFDESTRUCT","MAGNITUDE","TEETERDANCE","SPARKLINGARIA","SEARINGSHOT"]);
const ambos=new Set(["ROCKSLIDE","HEATWAVE","BLIZZARD","MUDDYWATER","ICYWIND","HYPERVOICE","DAZZLINGGLEAM","SNARL","RAZORLEAF","SWIFT","TWISTER","ERUPTION","WATERSPOUT","AIRCUTTER","ELECTROWEB","PRECIPICEBLADES","ORIGINPULSE","STRUGGLEBUG","DISARMINGVOICE","INCINERATE","ACID","BREAKINGSWIPE"]);
type Campo=Combatiente[];
type Accion={apoyo?:string; inmune?:boolean; nombre:string; tipo?:Combatiente["tipos"][number]; objetivo:number; dano:number[]; minimo:number[]; propio:number; coste:number};
const ps=(m:Combatiente)=>m.ps ?? 100;
const area=(codigo="")=>todos.has(codigo)||ambos.has(codigo);
function acciones(a:Combatiente,socio:Combatiente,rivales:Campo,inverso:boolean,entrada:boolean) {
  const opciones:Accion[]=[];
  for(const m of a.ataques){
    const reparto=area(m.codigo);
    const factor=reparto ? .75 : 1;
    const golpes=rivales.map(r=>estimar(a,r,m,inverso,entrada));
    const propio=todos.has(m.codigo ?? "") ? estimar(a,socio,m,inverso,entrada).max*factor : 0;
    for(const j of reparto?[-1]:[0,1]){
      const alcanza=(i:number)=>j===-1||i===j;
      const dano=golpes.map((g,i)=>alcanza(i)?(g.min+g.max)/2*factor*g.precision/100:0);
      if(!dano.some(n=>n>0)) continue;
      opciones.push({nombre:m.nombre,tipo:golpes[Math.max(j,0)].tipo,objetivo:j,dano,propio,inmune:todos.has(m.codigo ?? "") && propio===0,
        minimo:golpes.map((g,i)=>alcanza(i)&&g.precision>=100?g.min*factor:0),
        coste:["EXPLOSION","SELFDESTRUCT"].includes(m.codigo ?? "")?100:Math.max(0,...golpes.filter((_,i)=>alcanza(i)).map(g=>g.coste))});
    }
  }
  for(const {nombre,clave} of apoyos(a)){
    const defensa=protege(clave);
    if(!defensa && !rivales.some(r=>r.ataques.some(m=>cubrePantalla(clave,m.especial,m.codigo))) &&
      !(clave==="viento afin" && rivales.some(r=>ganaVelocidad(socio,r,entrada)))) continue;
    opciones.push({nombre,apoyo:clave,objetivo:defensa?-2:-3,dano:[0,0],minimo:[0,0],propio:0,coste:0});
  }
  return opciones;
}

// El riesgo de cada aliado contempla que ambos rivales lo elijan como objetivo.
// Solo descontamos una respuesta si el KO previo no depende del rango ni de un empate.
export function planesDobles(pareja:Campo,rivales:Campo,inverso:boolean,entrada:boolean) {
  if(pareja.length!==2 || rivales.length!==2) return [];
  const campo=campoCompartido([...pareja,...rivales]);
  const activos=campo.slice(0,2);
  rivales=campo.slice(2);
  const opciones=activos.map((a,i)=>acciones(a,activos[1-i],rivales,inverso,entrada));
  const golpes=rivales.map(r=>activos.map(a=>r.ataques.map(m=>{
    const g=estimar(r,a,m,inverso,entrada);
    return {...g,max:g.max*(area(m.codigo) ? .75 : 1)};
  }).sort((a,b)=>b.max-a.max)));
  const rapido=rivales.map(r=>activos.map(a=>velocidad(a,r,entrada)>velocidad(r,a,entrada)));
  return opciones[0].flatMap(x=>opciones[1].flatMap(y=>{
    if(x.apoyo && y.apoyo) return [];
    const turnos=[x,y];
    const antes=rivales.map((r,j)=>turnos.reduce((s,t,i)=>s+(rapido[j][i]?t.minimo[j]:0),0)>=ps(r));
    const fuego=turnos.map((t,i)=>t.objetivo===-2?0:turnos[1-i].propio);
    const soporte=turnos.findIndex(t=>t.objetivo===-3);
    const clave=turnos[soporte]?.apoyo ?? "";
    const amenazas=golpes.map((grupo,j)=>grupo.map(lista=>antes[j]?0:Math.max(0,...lista.map(m=>
      m.max*(rapido[j][soporte] && cubrePantalla(clave,m.especial,m.codigo) ? 2/3 : 1)))));
    const riesgo=turnos.map((t,i)=>t.coste+fuego[i]+(t.objetivo===-2?0:
      amenazas.reduce((s,a)=>s+a[i],0)));
    const ventajas:string[]=[];
    let beneficio=0;
    for(const [i,t] of turnos.entries()){
      const socio=activos[1-i], usuario=activos[i];
      if(t.inmune) ventajas.push(socio.nombre+" es inmune a "+t.nombre+".");
      if(t.objetivo===-2){
        const ataques=golpes.flatMap((grupo,j)=>!antes[j] && grupo[i][0]?.max>0?[grupo[i][0].nombre]:[]);
        if(ataques.length===2){
          ventajas.push("Si ambos van por "+usuario.nombre+", bloqueas "+ataques.join(" y ")+". Si apuntan a "+socio.nombre+", queda expuesto.");
          // Valorar la cobertura ante dos amenazas sin dar por hecho el blanco de la IA.
          beneficio+=Math.min(35,Math.min(amenazas[0][i],amenazas[1][i])*.5);
        }else if(turnos[1-i].propio>0) ventajas.push(t.nombre+" también evita el daño de "+turnos[1-i].nombre+".");
        else if(!ataques.length) return [];
      }
      if(t.objetivo===-3){
        if(riesgo[i]>=ps(usuario) && rivales.every((_,j)=>!rapido[j][i])) return [];
        if(clave==="viento afin"){
          const superados=rivales.filter((r,j)=>!antes[j] && ganaVelocidad(socio,r,entrada));
          if(!superados.length) return [];
          beneficio+=18*superados.length;
          ventajas.push(socio.nombre+" ganaría velocidad frente a "+superados.map(r=>r.nombre).join(" y ")+".");
        }else{
          const ahorro=golpes.reduce((s,g,j)=>s+(antes[j]?0:g.reduce((v,l,k)=>v+(l[0]?.max ?? 0)-amenazas[j][k],0)),0);
          if(ahorro<1) return [];
          beneficio+=Math.min(32,ahorro*.4);
          ventajas.push(t.nombre+" reduce el daño "+(clave==="reflejo"?"físico":"especial")+" de los ataques posteriores a su uso.");
        }
      }
    }
    antes.forEach((ko,j)=>{if(ko) ventajas.push("Puedes evitar la respuesta de "+rivales[j].nombre+" si atacas primero.");});
    const bajas=riesgo.filter((n,i)=>n>=ps(pareja[i])).length;
    const avance=rivales.reduce((s,r,j)=>s+Math.min(ps(r),x.dano[j]+y.dano[j])+
      (antes[j]?60:x.minimo[j]+y.minimo[j]>=ps(r)?30:0),0);
    const puntos=avance+beneficio-bajas*55-Math.max(...riesgo)*.35-(riesgo[0]+riesgo[1])*.12-fuego[0]-fuego[1];
    const estilo=soporte>=0?"Apoyar y atacar":turnos.some(t=>t.objetivo===-2)?"Proteger y atacar":
      turnos.some(t=>t.objetivo===-1)?"Ataque de área":x.objetivo===y.objetivo?"Concentrar ataques":"Repartir ataques";
    return [{pareja,turnos,riesgo,fuego,puntos,estilo,ventajas}];
  })).sort((a,b)=>b.puntos-a.puntos);
}
