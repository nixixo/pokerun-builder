import { useState } from "react";
import { Check, ChevronsUpDown, Plus, Swords, Users } from "lucide-react";
import { ZoneSpriteImg } from "./zoneSpriteImage";
import { TYPE_LABEL_ES } from "./TipoCombate";
import { TYPE_COLORS } from "./typeColors";
import type { PokeType } from "../shared/combate/typeChart";
import styles from "./MarcadorCombate.module.css";

type Opcion = {
  valor:number;
  nombre:string;
  nivel:number|string;
  tipos:PokeType[];
  sprite?:string|null;
  ps?:number;
};
type LadoProps = {
  seleccion:number;
  opciones:Opcion[];
  cambiar:(valor:number)=>void;
};

function Tipos({tipos}:{tipos:PokeType[]}) {
  return <span className={styles.tipos}>{tipos.map(t=>
    <span key={t} style={{color:TYPE_COLORS[t],backgroundColor:TYPE_COLORS[t]+"24"}}>{TYPE_LABEL_ES[t]}</span>)}</span>;
}

function Lado({datos,rival=false,abrir}:{datos:LadoProps; rival?:boolean; abrir:()=>void}) {
  const mon=datos.opciones.find(o=>o.valor===datos.seleccion);
  if (!mon) return <>
    <div className={styles.figura+" "+styles.aliado}><Plus className="text-sky-200"/></div>
    <div className={styles.ficha+" "+styles.propio}>
      <span className={styles.selector}>TU EQUIPO</span>
      <strong>Sin titular</strong>
    </div>
  </>;
  const ps=mon.ps ?? 100;
  return <>
    <div className={styles.figura+" "+(rival?styles.enemigo:styles.aliado)}>
      <ZoneSpriteImg rawUrl={mon.sprite} alt={mon.nombre} placeholderClassName="size-14"/>
    </div>
    <button className={styles.ficha+" "+(rival?styles.rival:styles.propio)}
      aria-label={(rival?"Rival en campo":"Tu Pokémon en campo")+" · "+mon.nombre+" · Nv. "+mon.nivel}
      onClick={abrir}>
      <span className={styles.selector}>
        <span>{rival?"RIVAL":"TU EQUIPO"}</span><span>Nv. {mon.nivel}</span>
      </span>
      <span className="flex items-center justify-between gap-1">
        <strong className="break-words text-base leading-tight text-white">{mon.nombre} <span className="sr-only">{ps} %</span></strong>
        <ChevronsUpDown className="size-4 shrink-0 text-sky-200"/>
      </span>
      <span className="my-1 flex items-center gap-1 text-[11px] font-bold tabular-nums text-slate-200">
        PS <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-700">
          <span className={`block h-full rounded-full transition-[width] motion-reduce:transition-none ${ps>50?"bg-emerald-400":ps>20?"bg-amber-400":"bg-rose-500"}`} style={{width:ps+"%"}}/>
        </span>{ps} %
      </span>
      <Tipos tipos={mon.tipos}/>
    </button>
  </>;
}

export function MarcadorCombate({activo,rival}:{activo:LadoProps; rival:LadoProps}) {
  const [lado,mostrar]=useState<"rival"|"equipo">("rival");
  const hayEquipo=activo.opciones.length>0;
  const contrario=lado==="rival" || !hayEquipo;
  const lista=contrario?rival:activo;
  return <div className={styles.campo}>
    <div className={styles.arena}>
      <div className={styles.luces}/>
      <Lado datos={rival} rival abrir={()=>mostrar("rival")}/>
      <Lado datos={activo} abrir={()=>mostrar("equipo")}/>
    </div>
    <div className="border-t border-sky-800 bg-[#08162b] p-2">
      <div className="mb-2 flex gap-1 rounded-xl bg-slate-950 p-1 text-xs font-bold">
        <button className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-lg aria-pressed:bg-rose-950 aria-pressed:text-rose-200" aria-pressed={contrario} onClick={()=>mostrar("rival")}>
          <Swords className="size-4"/>Rival
        </button>
        {hayEquipo && <button className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-lg aria-pressed:bg-sky-900 aria-pressed:text-cyan-100" aria-pressed={!contrario} onClick={()=>mostrar("equipo")}>
          <Users className="size-4"/>Tu equipo
        </button>}
      </div>
      <div className={styles.lista} role="group" aria-label={contrario?"Pokémon del rival":"Pokémon de tu equipo"}>
        {lista.opciones.map(o=><button key={o.valor} onClick={()=>{if(o.valor!==lista.seleccion)lista.cambiar(o.valor);}}
          aria-label={`Usar ${o.nombre} · Nv. ${o.nivel}`} aria-pressed={o.valor===lista.seleccion}
          className={styles.opcion+" "+(contrario?styles.rival:styles.propio)}>
          <span className={styles.retrato} style={{backgroundColor:(TYPE_COLORS[o.tipos[0]] || "#94a3b8")+"20"}}>
            <ZoneSpriteImg rawUrl={o.sprite} alt="" className="w-full aspect-square [image-rendering:pixelated]"/>
          </span>
          <span className="grid min-w-0 gap-1">
            <span className="flex flex-wrap items-center gap-x-1 text-xs text-slate-300">
              <strong className="break-words text-sm text-white">{o.nombre}</strong>Nv. {o.nivel}
            </span>
            <Tipos tipos={o.tipos}/>
          </span>
          {o.valor===lista.seleccion && <Check className={styles.marca} aria-hidden="true"/>}
        </button>)}
      </div>
    </div>
  </div>;
}

export function BarraDanio({min,max,recibido=false}:{min:number;max:number;recibido?:boolean}) {
  const color=recibido ? max>=75?"bg-rose-400":max>=40?"bg-amber-400":"bg-sky-400" : "bg-emerald-400";
  return <span aria-hidden="true" className="relative mt-1.5 block h-2 overflow-hidden rounded-full bg-slate-800">
    <span className={`absolute inset-y-0 left-0 opacity-50 ${color}`} style={{width:Math.min(100,max)+"%"}}/>
    <span className={`absolute inset-y-0 left-0 ${color}`} style={{width:Math.min(100,min)+"%"}}/>
  </span>;
}
