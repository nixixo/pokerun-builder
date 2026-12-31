import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export const botonGuia = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-200 transition hover:border-sky-500 hover:text-sky-200 disabled:opacity-50";
export const herramienta = "inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-1 text-xs font-semibold text-slate-200 hover:border-sky-500 hover:text-sky-200 sm:px-3 max-[470px]:flex-col max-[470px]:gap-0.5 max-[470px]:py-1 max-[350px]:text-[11px]";
export const panelGuia = "min-w-0 rounded-2xl border border-slate-700/80 bg-slate-900/80 shadow-sm";
export const tarjetaGuia = "min-w-0 rounded-xl border border-slate-700/70 bg-slate-950/55 p-3";
export const dialogoGuia = "flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm";
export const fichaGuia = "max-h-full w-full max-w-sm overflow-y-auto rounded-2xl border bg-slate-950 text-slate-100 shadow-2xl";
export const campoGuia = "min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/70 py-2 pl-8 pr-8 text-base text-slate-100 outline-none focus:border-sky-400";

export function Desplegable({children, principal=false, onActivate}:{children:ReactNode; principal?:boolean; onActivate?:()=>void}) {
  return <summary onClick={onActivate ? event => {
    event.preventDefault();
    onActivate();
  } : undefined} className={`flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl py-2 font-semibold hover:text-sky-200 [&::-webkit-details-marker]:hidden [details[open]>&>svg:last-child]:rotate-180 ${principal?"px-3 text-sm text-slate-100":"px-1 text-[13px] text-sky-200"}`}>
    {children}
    <ChevronDown aria-hidden="true" className="ml-auto size-4 shrink-0 text-sky-300 motion-safe:transition-transform"/>
  </summary>;
}
