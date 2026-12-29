import { ArrowRight, Shield, ShieldAlert, Swords, Target, UserRound } from "lucide-react";
import { ZoneSpriteImg } from "./zoneSpriteImage";
import { getTrainerSpriteUrl } from "./trainerSprites";
import type { balance } from "./planEquipo";

type Balance = ReturnType<typeof balance>;

export function Miniatura({ nombre, url }: { nombre: string; url?: string | null }) {
  return <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-slate-950/70 ring-1 ring-inset ring-white/10">
    {nombre ? <ZoneSpriteImg rawUrl={url} alt="" className="size-11 object-contain [image-rendering:pixelated]" placeholderClassName="size-6 opacity-50" />
      : <span className="text-xl text-sky-300">+</span>}
  </span>;
}

export function ProximoRival({nombre,zona,cubiertos,total,children,sprite}: {
  nombre:string; zona:string; sprite?:string|null; cubiertos:number; total:number; children:React.ReactNode;
}) {
  const url = getTrainerSpriteUrl(nombre,zona);
  return <details className="min-w-0 rounded-xl border border-slate-700/80 bg-gradient-to-br from-slate-800/80 to-slate-950 p-3">
    <summary className="flex cursor-pointer items-center gap-3">
      <span className="grid h-16 w-12 shrink-0 place-items-center rounded-lg bg-sky-950/60">
        {url ? <img className="size-full object-contain [image-rendering:pixelated]" alt="" src={url}/> : sprite ? <Miniatura nombre={nombre} url={sprite}/> : <UserRound className="text-sky-300"/>}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-sky-300">{zona}</span>
        <strong className="block leading-tight">{nombre}</strong>
        <span className="mt-2 flex items-center gap-2 text-xs text-slate-300">
          <span className="flex flex-1 gap-1" aria-hidden="true">{Array.from({length:total},(_,j)=>
            <span key={j} className={`h-1.5 flex-1 rounded-full ${j<cubiertos?"bg-emerald-400":"bg-slate-600"}`}/>)}</span>
          {cubiertos}/{total} con ventaja ▾
        </span>
      </span>
    </summary>
    <div className="mt-2 divide-y divide-slate-800">{children}</div>
  </details>;
}

const metricas = [
  ["Ventajas", "total", Target],
  ["Debilidades repetidas", "riesgos", ShieldAlert],
  ["Tipos resistidos o inmunes", "defensas", Shield],
  ["Cobertura ofensiva", "cobertura", Swords],
] as const;

export function Comparacion({antes, despues}: {antes:Balance; despues:Balance}) {
  return <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
    {metricas.map(([titulo,k,Icono])=>{
      const d=(despues[k]-antes[k])*(k==="riesgos"?-1:1);
      return <div key={k} className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5">
        <span className="flex items-center gap-1.5 text-xs text-slate-300"><Icono className="size-4 shrink-0 text-sky-400"/>{titulo}</span>
        <strong className="mt-1 flex items-center gap-2 text-lg tabular-nums">
          {antes[k]} <ArrowRight className="size-4 text-slate-500"/>
          <span className={d>0?"text-emerald-300":d<0?"text-rose-300":"text-slate-400"}>{despues[k]}</span>
        </strong>
      </div>;
    })}
  </div>;
}
