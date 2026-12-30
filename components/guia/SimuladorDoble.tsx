import { ZoneSpriteImg } from "./zoneSpriteImage";
import campo from "./MarcadorCombate.module.css";
import { useState } from "react";
import { ShieldAlert, Swords } from "lucide-react";
import { EstadoVacio } from "../shared/EstadoVacio";
import { Miniatura } from "./PlanVisual";
import { TypeBadge } from "./TipoCombate";
import { usePokemonZSprites } from "./usePokemonZSprites";
import type { Combatiente } from "./estrategia";
import { planesDobles } from "./dobles";

type Grupo=Combatiente[];
export function SimuladorDoble({aliados,rivales,apoyo,nombre,inverso,entrada}:{
  aliados:Grupo; rivales:Grupo; apoyo:Grupo; nombre?:string; inverso:boolean; entrada:boolean;
}){
  const {getSpriteUrl}=usePokemonZSprites();
  const [enemigos,cambiar]=useState([0,1]);
  const [fijos,fijar]=useState<number[]>([]);
  const [invitado,elegir]=useState(0);
  const frente=enemigos.map(i=>rivales[i]).filter(Boolean);
  const pares=aliados.flatMap((a,i)=>nombre ? apoyo[invitado] ? [[a,apoyo[invitado]]] : [] :
    aliados.slice(i+1).map(b=>[a,b]));
  const validos=pares.filter(par=>fijos.every(i=>!aliados[i] || par.includes(aliados[i])));
  const opciones=validos.map(par=>planesDobles(par,frente,inverso,entrada))
    .filter(p=>p.length).sort((a,b)=>b[0].puntos-a[0].puntos);
  const planes=opciones[0] ?? [];
  const pareja=planes[0]?.pareja ?? validos[0] ?? fijos.map(i=>aliados[i]);
  const distintos=planes.filter((p,i)=>planes.findIndex(q=>q.estilo===p.estilo)===i);
  const proteccion=distintos.find(p=>p.estilo==="Proteger y atacar" && p.ventajas.length);
  const destacados=[...new Set([distintos[0],proteccion,...distintos].filter(p=>!!p))].slice(0,3);
  function fila(titulo:string,grupo:Grupo,seleccion:Grupo,accion:(i:number)=>void) {
    return <div role="group" aria-label={titulo}>
      <p className="mb-1 text-xs font-bold text-sky-200">{titulo}</p>
      <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">{grupo.map((m,i)=>
        <button key={i} aria-pressed={seleccion.includes(m)} onClick={()=>accion(i)}
          className="flex min-w-0 flex-col items-center rounded-xl border border-slate-700 bg-slate-950 p-1 text-xs aria-pressed:border-cyan-300 aria-pressed:bg-cyan-950">
          <Miniatura nombre={m.nombre} url={getSpriteUrl(m.nombre)}/>
          <span className="max-w-full break-words">{m.nombre}</span>
          <span className="text-slate-400">Nv. {m.nivel}</span>
        </button>)}</div>
    </div>;
  }
  return <section aria-label="Combate doble" className="space-y-3 rounded-2xl border border-sky-800 bg-slate-900/80 p-2">
    <div className={campo.campo} aria-label="Campo de dobles" role="group">
      <div className={campo.luces}/>
      <div className={campo.arena} style={{height:"auto"}}>
        {[frente,pareja].map((lado,i)=><div key={i} className={"relative grid w-[92%] max-w-lg grid-cols-2 gap-2 p-2 "+(i?"mr-auto":"ml-auto")}>
          {lado.map((m,j)=><div key={j} className={"flex min-w-0 items-center "+(i?"flex-col-reverse":"flex-col")}>
            <div className={"w-full rounded-lg border bg-slate-950/85 px-2 py-1 shadow-lg "+(i?"border-cyan-300/60":"border-rose-300/60")}>
              <div className="flex flex-wrap items-center justify-between gap-x-1 text-xs">
                <strong className="[overflow-wrap:anywhere]">{m.nombre}</strong><span className="text-[10px] text-slate-300">Nv. {m.nivel}</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-700" aria-label={`PS ${m.ps??100}%`} role="img">
                <div className="h-full bg-emerald-400" style={{width:(m.ps??100)+"%"}}/>
              </div>
            </div>
            <div className="relative isolate mb-1 flex w-full justify-center">
              <div className={"absolute bottom-0 -z-10 h-4 w-4/5 max-w-32 rounded-[100%] border shadow-lg "+(i?"border-cyan-200/60 bg-cyan-300/30":"border-rose-200/60 bg-rose-300/25")}/>
              <ZoneSpriteImg rawUrl={getSpriteUrl(m.nombre)} alt={m.nombre} placeholderClassName="size-[clamp(4rem,21cqw,6rem)] p-3 opacity-60" className={"size-[clamp(4rem,21cqw,6rem)] object-contain drop-shadow-lg [image-rendering:pixelated] "+(i?"-scale-x-100":"")}/>
            </div>
          </div>)}
        </div>)}
      </div>
    </div>
    <p className="px-1 text-xs text-slate-400">Cada selección reemplaza a la más antigua.</p>
    {fila("Rivales en campo",rivales,frente,i=>{
      cambiar([enemigos.includes(i)?enemigos.find(j=>j!==i)!:enemigos[1],i]);
    })}
    {!!aliados.length && fila("Tu apertura",aliados,pareja,i=>{
      const actual=pareja.map(m=>aliados.indexOf(m)).filter(k=>k>=0);
      if(actual.includes(i)) fijar([...actual.filter(j=>j!==i),i]);
      else fijar(nombre?[i]:[...actual.slice(-1),i]);
    })}
    {nombre && fila(nombre,apoyo,[apoyo[invitado]],elegir)}
    {!!aliados.length && <button className="min-h-11 w-full rounded-xl bg-sky-950 text-xs font-bold text-sky-200" onClick={()=>fijar([])}>
      {nombre?"Recomendar acompañante":"Recomendar pareja"}
    </button>}
    {!planes.length && <EstadoVacio titulo="Faltan datos para esta pareja" detalle="Añade titulares con ataques de daño o Protección. Comprueba los movimientos de ambos aliados."/>}
    {destacados.map((p,k)=><details key={p.estilo} open={k===0} className="rounded-xl border border-slate-700 bg-slate-950/70 p-2">
      <summary className="min-h-10 cursor-pointer py-2 font-bold text-cyan-200">
        {k===0?"Apertura · ":"Alternativa · "}{p.estilo}
      </summary>
      {p.ventajas.length>0 && <div className="mb-2 rounded-lg bg-sky-950/60 p-2 text-xs text-sky-100">{p.ventajas.join(" ")}</div>}
      <div className="grid gap-2 sm:grid-cols-2">{p.turnos.map((t,i)=>
        <div key={i} className="min-w-0 rounded-lg bg-slate-800 p-2 text-xs">
          <div className="flex items-center gap-2"><Miniatura nombre={p.pareja[i].nombre} url={getSpriteUrl(p.pareja[i].nombre)}/>
            <strong className="break-words">{p.pareja[i].nombre}{nombre && i===1?" · IA":""}</strong></div>
          <div className="my-2 flex flex-wrap items-center gap-1"><Swords className="size-4 text-cyan-300"/>{t.nombre}
            {t.tipo && <TypeBadge type={t.tipo}/>}</div>
          {t.objetivo===-2 ? "Evita el daño directo" : t.objetivo===-3 ? "Apoyo al equipo" : frente.map((m,j)=>t.objetivo===-1||j===t.objetivo ?
            <div key={j} className="text-emerald-300">→ {m.nombre} · ≈ {Math.round(t.dano[j])} %</div>:null)}
          <div className="mt-2 border-t border-slate-700 pt-1 text-amber-200">
            <ShieldAlert className="mr-1 inline size-4"/>Riesgo · hasta {Math.ceil(p.riesgo[i])} % de PS
            {p.fuego[i]>0 && <strong className="block text-rose-300">Incluye daño aliado · {Math.ceil(p.fuego[i])} %</strong>}
          </div>
        </div>)}</div>
    </details>)}
    <div className="rounded-xl bg-slate-950/70 p-2 text-xs text-slate-300">
      Estimación del primer turno. El riesgo supone que ambos rivales atacan al mismo Pokémon. Sin prioridad ni críticos.
      {nombre && " El aliado decide su propia acción."}
      {[...frente,...pareja].some(m=>!m.ataques.length) && " Faltan ataques de daño registrados."}
    </div>
  </section>;
}
