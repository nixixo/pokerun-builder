import { Shuffle } from "lucide-react";
import type { Zone } from "./types";

// Las notas de la guía incluyen tanto ubicaciones como una misión de desbloqueo.
export function avisosProdige(zone: Pick<Zone,"notas_generales"|"objetos">) {
  const textos = [...zone.notas_generales, ...zone.objetos.map(o => o.nombre + " " + o.detalle)];
  return textos.flatMap((texto,i)=>{
    if (!/\ble prodige\b/i.test(texto)) return [];
    if (/Dandelio/i.test(texto)) return [{titulo:"Le Prodige · Desbloqueo", detalle:"Habla con Dandelio en la Isla del Olvido y con Sudowoodo en la parte alta del pueblo. Reúnelos para desbloquear varios intercambios."}];
    const detalle = /al primer .*Le Prodige/i.test(texto)
      ? textos[i+1] || texto
      : texto.split(/Nota:\s*/i).find(s=>/le prodige/i.test(s))?.replace(/^-\s*/,"").split(/, también habrá/i)[0].trim() || texto;
    return [{titulo:"Le Prodige", detalle}];
  });
}

export function LeProdige({zone}:{zone:Zone}) {
  return avisosProdige(zone).map(({titulo,detalle})=>
    <details key={detalle} className="max-w-full rounded-xl border border-cyan-400/40 bg-cyan-950/50 px-3 text-sm text-cyan-100">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
        <Shuffle className="size-4 shrink-0 text-cyan-300"/>{titulo}<span aria-hidden="true">▾</span>
      </summary>
      <div className="max-w-sm space-y-2 pb-3 text-[13px]">
        <p>{detalle}</p>
        <p className="text-slate-200">Ofrece cualquier Pokémon y recibe una oferta aleatoria de estadísticas base similares.</p>
        {titulo==="Le Prodige" && <p className="text-amber-200">Guarda antes de hablarle. Si rechazas la oferta, no habrá otra.</p>}
      </div>
    </details>);
}
