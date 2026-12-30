import { Desplegable } from "./Interfaz";
import { ChevronDown, Shield, Swords, Target } from "lucide-react";
import type { Combatiente, Cruce } from "./estrategia";
import { buscarRefuerzo, type Refuerzo, type perfilSimulado } from "./planEquipo";
import type { Slot } from "../team-builder/types";
import { useState } from "react";
import type { Opcion } from "./prepararEquipo";
import type { Ficha } from "./banquillo";
import { Miniatura } from "./PlanVisual";
import { usePokemonZSprites } from "./usePokemonZSprites";
import { TypeBadge } from "./TipoCombate";

export type Candidato={slot:Slot; retirados:string[]; f:Ficha; sugerencias:Opcion[]; cruces:Cruce[]; p:ReturnType<typeof perfilSimulado>};
const rango=(g:Cruce["ataques"][number])=>g.efectividad ? Math.floor(g.min)+"–"+Math.ceil(g.max)+" %" : "Inmune";

export function PlanPorRival({rivales,candidatos,elegidos,cambios,aplicar}:{
  cambios:Refuerzo[]; aplicar:(c:Refuerzo)=>void; rivales:Combatiente[]; candidatos:Candidato[]; elegidos:number[];
}){
  const {getSpriteUrl}=usePokemonZSprites();
  const [objetivo,ver]=useState<number|null>(null);
  const propuesta=objetivo===null ? null : buscarRefuerzo(candidatos.map(c=>c.p),elegidos,objetivo,
    cambios.flatMap(c=>[c.principal,c.entra]));
  return <section aria-label="Plan por rival" className="mt-3 space-y-2">
    <h3 className="font-bold text-sky-200">Plan por rival</h3>
    {rivales.map((r,j)=>{
      const ranking=candidatos.map((c,i)=>({i,f:c.f,c:c.cruces[j],e:c.p.cruces[j]}))
        .sort((a,b)=>b.e.puntos-a.e.puntos);
      const grupo=ranking.filter(a=>elegidos.includes(a.i));
      const mejor=grupo[0];
      const favorables=grupo.filter(a=>a.e.favorable);
      const cambio=cambios.find(c=>c.rival===j);
      const refuerzo=propuesta?.rival===j ? candidatos[propuesta.entra] : null;
      const duelo=refuerzo?.p.cruces[j];
      const debilitados=propuesta && refuerzo ? rivales.flatMap((otro,k)=>{
        if(k===j || propuesta.sinRespuesta.includes(k)) return [];
        const mejorDe=(ids:number[])=>Math.max(...ids.map(id=>candidatos[id].p.calidad[k]));
        const previo=mejorDe(elegidos), nuevo=mejorDe(propuesta.equipo);
        return previo>nuevo ? [otro.nombre+" "+previo+" → "+nuevo] : [];
      }) : [];
      const {ataque,amenaza,remate,aguanta}=mejor.e;
      const alternativa=grupo.slice(1).find(a=>a.e.ataque && (a.e.aguanta || a.e.remate));
      return <details key={j} className="group rounded-xl border border-slate-700 bg-slate-950/70 p-2 text-xs">
        <summary className="flex cursor-pointer list-none items-center gap-2">
          <Miniatura nombre={r.nombre} url={getSpriteUrl(r.nombre)}/>
          <span className="min-w-0 flex-1 break-words">
            <strong className="block text-sm text-white">{r.nombre} · Nv. {r.nivel}</strong>
            <span className="block text-cyan-200">{favorables.length} {favorables.length===1?"respuesta favorable":"respuestas favorables"}</span>
            <span className="text-sky-200">{mejor.f.nombre} · {mejor.e.puntos}/100</span>
            <span className="block text-slate-300">{ataque ? ataque.nombre+" · "+rango(ataque) : "Sin ataque eficaz"}</span>
          </span>
          <ChevronDown className="size-4 shrink-0 group-open:rotate-180"/>
        </summary>
        <div className="mt-2 space-y-2">
          <div className="rounded-lg bg-slate-800 p-2">
            <strong className="flex items-center gap-1 text-emerald-200"><Swords className="size-4"/>Primer cruce</strong>
            <p>{remate?"Posible KO antes de recibir daño, salvo prioridad o protección.":!amenaza?"Sin ataques rivales de daño estimable.":aguanta?"Aguanta el golpe más fuerte registrado.":"Riesgo de KO si el rival acierta su mejor golpe."}</p>
            {amenaza && <p className="text-amber-200">{amenaza.nombre} · {rango(amenaza)}</p>}
            {alternativa?.e.ataque && <p className="mt-1 text-sky-200">Alternativa · {alternativa.f.nombre} con {alternativa.e.ataque.nombre}</p>}
          </div>
          {cambio ? <div role="status" className="rounded-xl bg-emerald-950 p-3 text-emerald-200">
            Entra {candidatos[cambio.entra].f.nombre} por {candidatos[cambio.sale].f.nombre} en el plan.
          </div> : <div className="rounded-xl border border-cyan-800/70 bg-cyan-950/30 p-2">
            <button className="min-h-11 w-full rounded-lg bg-sky-900 px-2 font-semibold text-cyan-100"
              aria-expanded={objetivo===j} onClick={()=>ver(objetivo===j?null:j)}>
              <Target className="mr-1 inline size-4"/>{objetivo===j?"Cerrar propuesta":"Buscar refuerzo contra "+r.nombre}
            </button>
            {objetivo===j && (propuesta && refuerzo && duelo?.ataque ? <>
              <div className="my-2 grid grid-cols-2 gap-2">
                {[propuesta.sale,propuesta.entra].map((id,k)=><div key={id} className="flex min-w-0 flex-col items-center rounded-lg bg-slate-900 p-1 text-center">
                  <span className={k?"text-emerald-300":"text-amber-200"}>{k?"Entra":"Sale"}</span>
                  <Miniatura nombre={candidatos[id].f.nombre} url={candidatos[id].slot.sprite || getSpriteUrl(candidatos[id].f.nombre)}/>
                  <strong className="max-w-full break-words">{candidatos[id].f.nombre}</strong>
                  {candidatos[id].p.calidad[j]}/100
                </div>)}
              </div>
              <p className="text-emerald-200">{duelo.ataque.nombre} · {rango(duelo.ataque)}</p>
              {refuerzo.sugerencias.filter(s=>s.movimiento.name===duelo.ataque?.nombre).map(s=>
                <p key={s.origen}>Por aprender · {s.origen}</p>)}
              {duelo.amenaza && <p>Recibe {duelo.amenaza.nombre} · {rango(duelo.amenaza)}</p>}
              {!!debilitados.length && <p className="mt-1 text-amber-200">Baja la mejor puntuación · {debilitados.join(", ")}</p>}
              <p className="my-2 text-amber-200">{propuesta.sinRespuesta.length
                ? "Sin respuesta favorable contra "+propuesta.sinRespuesta.map(k=>rivales[k].nombre).join(", ")
                : "Conservas la cobertura de los demás rivales."}</p>
              <button className="min-h-11 w-full rounded-lg bg-cyan-300 font-bold text-slate-950"
                onClick={()=>{aplicar(propuesta);ver(null);}}>Aplicar solo al plan</button>
            </> : <p role="status" className="p-2 text-center text-slate-300">{candidatos.length<=6
              ? "Ya están todos los candidatos en el plan."
              : "No hay un cambio que añada otra respuesta favorable y conserve tus refuerzos."}</p>)}
          </div>}
          {!!r.ataques.length && <div className="rounded-lg bg-sky-950/50 p-2">
            <strong className="flex items-center gap-1 text-sky-200"><Shield className="size-4"/>Quién puede entrar</strong>
            {r.ataques.map((m,k)=>{
              const entradas=grupo.flatMap(a=>{
                const g=a.c.peligros.find(g=>g.nombre===m.nombre);
                return g?[{nombre:a.f.nombre,g,riesgo:g.max/(a.c.aliado.ps ?? 100)}]:[];
              }).sort((a,b)=>Number(a.g.ko)-Number(b.g.ko)||a.riesgo-b.riesgo);
              const defensa=entradas[0];
              return defensa && <div key={k} className="mt-2 border-t border-sky-800 pt-2">
                <div className="flex flex-wrap items-center gap-1"><TypeBadge type={m.tipo}/>{m.nombre}</div>
                <p className={defensa.g.ko?"text-rose-300":"text-emerald-200"}>{defensa.nombre} · {rango(defensa.g)}{defensa.g.ko && " · Riesgo de KO"}</p>
              </div>;
            })}
          </div>}
          <details><Desplegable>Comparar los {ranking.length} candidatos</Desplegable>
            <div className="max-h-64 overflow-y-auto">
              {ranking.map(({i,f,e})=><div key={i} className="border-t border-slate-700 py-2">
                <strong className={elegidos.includes(i)?"text-emerald-200":"text-slate-200"}>{f.nombre} · {e.puntos}/100</strong>
                <p>{f.puesto===undefined?"Banquillo":"Titular "+(f.puesto+1)}{elegidos.includes(i)?" · Elegido":""}</p>
                <p>{e.ataque?e.ataque.nombre+" "+rango(e.ataque):"Sin ataque eficaz"}</p>
                {candidatos[i].sugerencias.filter(s=>s.movimiento.name===e.ataque?.nombre).map(s=>
                  <p key={s.origen} className="text-cyan-200">Por aprender · {s.origen}</p>)}
                {e.amenaza && <p className="text-amber-200">Recibe · {e.amenaza.nombre} {rango(e.amenaza)}</p>}
              </div>)}
            </div>
          </details>
        </div>
      </details>;
    })}
    <p className="text-xs text-slate-400">Puntos de duelo individual según daño, precisión, velocidad y riesgo. Los porcentajes indican PS, no probabilidades.</p>
  </section>;
}
