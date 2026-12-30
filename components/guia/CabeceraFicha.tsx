import { MapPin } from "lucide-react";
import { ZoneSpriteImg } from "./zoneSpriteImage";
import { TYPE_COLORS } from "./typeColors";
import { TypeBadge } from "./TipoCombate";
import type { SpeciesInfo } from "./useSpeciesData";
import type { Ficha } from "./banquillo";

const atributos = [["HP","PS"],["ATK","Atq"],["DEF","Def"],["SP.ATK","At. Esp."],["SP.DEF","Def. Esp."],["SPE","Vel"]] as const;
export function CabeceraFicha({f,info,url,zona}:{
  f:Ficha; info?:SpeciesInfo|null; url?:string|null; zona?:string;
}) {
  const tipos=info?.types ?? [];
  const color=TYPE_COLORS[tipos[0]] || "#67e8f9";
  const stats=info?.stats;
  return <>
    <div className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-white/10 p-2" style={{background:`linear-gradient(115deg,${color}44, #101d36 74%)`}}>
      <div className="relative grid size-20 shrink-0 place-items-center rounded-full border border-white/20 bg-white/5 shadow-inner ring-4 ring-white/5">
        <ZoneSpriteImg rawUrl={url} alt="" className="size-20 object-contain drop-shadow-lg [image-rendering:pixelated]"/>
      </div>
      <div className="min-w-0">
        <span className="text-xs font-bold uppercase tracking-widest text-slate-300">{f.puesto===undefined?"Banquillo":`Puesto ${f.puesto+1}`}</span>
        <h4 className="break-words text-xl font-black text-white">{f.nombre}</h4>
        <div className="mt-1 flex flex-wrap gap-1">{tipos.map(t=><TypeBadge key={t} type={t}/>)}</div>
        {zona && <p className="mt-1 flex items-center gap-1 text-xs text-slate-300"><MapPin className="size-3 shrink-0"/>{zona}</p>}
      </div>
    </div>
    {stats && <div className="rounded-xl bg-slate-950/60 p-2">
      <h5 className="mb-1 text-xs font-medium text-slate-300">Estadísticas base</h5>
      <div className="grid grid-cols-3 gap-x-3 gap-y-2">{atributos.map(([k,label])=>
        <div key={k}><div className="flex flex-wrap justify-between text-xs text-slate-300">{label}<strong className="text-white">{stats[k]}</strong></div>
          <div className="mt-1 h-1 rounded-full bg-white/10"><div className="h-full rounded-full" style={{width:Math.min(100,stats[k]/1.8)+"%",backgroundColor:color}}/></div>
        </div>)}</div>
    </div>}
  </>;
}
