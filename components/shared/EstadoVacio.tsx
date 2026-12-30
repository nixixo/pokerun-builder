import { CircleAlert } from "lucide-react";

export function EstadoVacio({titulo, detalle}: {titulo:string; detalle?:string}) {
  return <div className="my-2 flex flex-col items-center gap-2 rounded-2xl border border-sky-800/60 bg-gradient-to-b from-sky-950/60 to-slate-950/80 px-4 py-5 text-center">
    <span className="grid size-10 place-items-center rounded-full bg-sky-400/10 text-sky-300 ring-1 ring-sky-400/30"><CircleAlert className="size-5" aria-hidden="true"/></span>
    <strong className="text-sm text-slate-100">{titulo}</strong>
    {detalle && <p className="max-w-xs text-xs leading-relaxed text-slate-300">{detalle}</p>}
  </div>;
}
