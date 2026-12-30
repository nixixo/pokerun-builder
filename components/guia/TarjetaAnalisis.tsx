import type { ReactNode } from "react";
import { Crown } from "lucide-react";
import type { PokeType } from "../shared/combate/typeChart";
import { TypeBadge } from "./TipoCombate";
import { ZoneSpriteImg } from "./zoneSpriteImage";
import styles from "./nextImportantBattle.module.css";

export const panelAnalisis = "mt-3 rounded-xl border border-slate-700/60 bg-slate-950/40 p-2 sm:p-3";
export const rejillaAnalisis = styles.cards;

const tonos = {
  favorable: "border-emerald-500/40 bg-emerald-500/5",
  apoyo: "border-sky-500/30 bg-slate-900/70",
  neutro: "border-slate-700/60 bg-slate-900/70",
  riesgo: "border-rose-500/40 bg-rose-500/5",
  destacado: "border-amber-500/40 bg-amber-500/5",
};

export function TarjetaAnalisis({nombre, sprite, tipos, tono="neutro", destacados, corona, etiqueta, pie, children}:{
  nombre: string;
  sprite?: string | null;
  tipos: readonly PokeType[];
  tono?: keyof typeof tonos;
  destacados?: readonly PokeType[];
  corona?: boolean;
  etiqueta?: ReactNode;
  pie?: ReactNode;
  children?: ReactNode;
}) {
  return <article aria-label={nombre} className={`flex h-full min-w-0 flex-col gap-2 rounded-xl border border-l-[3px] p-2.5 ${tonos[tono]}`}>
    <div className="flex items-start gap-2.5">
      <div className="relative grid size-14 shrink-0 place-items-center rounded-xl bg-radial from-sky-800/40 to-slate-950/80 ring-1 ring-sky-300/15">
        {corona && <Crown aria-hidden="true" className="absolute -right-1 -top-1 size-4 text-amber-400 drop-shadow"/>}
        <ZoneSpriteImg rawUrl={sprite} alt={nombre} className="size-12 object-contain [image-rendering:pixelated]"/>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-1.5">
          <strong className="min-w-0 break-words text-sm text-slate-100">{nombre}</strong>
          {etiqueta}
        </div>
        <div className="mt-1 flex flex-wrap gap-1">
          {tipos.map(t=><TypeBadge key={t} type={t} destacado={destacados?.includes(t)}/>)}
        </div>
      </div>
    </div>
    <div className="flex flex-col gap-1 border-t border-slate-700/60 pt-1.5 text-xs leading-snug empty:hidden">
      {children}
    </div>
    {pie}
  </article>;
}
