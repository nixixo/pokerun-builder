import { useState, type ReactNode } from "react";
import { Crosshair, Flame, Info, Layers, Package, Swords, X, Zap } from "lucide-react";
import { Modal } from "../shared/Modal";
import { TYPE_COLORS, moveTypeChipStyle } from "./typeColors";
import type { MoveEntry } from "./useMoveTypes";

type Props = {
  description: string | null;
  children: ReactNode;
  label: string;
  movimiento?: MoveEntry | null;
  objeto?: boolean;
  sprite?: string | null;
};

export function HoverDescription({ description, children, label, movimiento, objeto, sprite }: Props) {
  const [open, setOpen] = useState(false);
  if (!description && !movimiento) return <>{children}</>;
  const color = (movimiento && TYPE_COLORS[movimiento.typeApi]) || (objeto ? "#fbbf24" : "#38bdf8");
  const Icono = movimiento ? Swords : objeto ? Package : Zap;
  return <>
    <button type="button" aria-label={`Información de ${label}`}
      onClick={() => setOpen(true)}
      className="inline-flex min-h-10 max-w-full items-center gap-1 rounded-lg text-left hover:bg-sky-900/30 focus-visible:outline-2 focus-visible:outline-sky-400">
      {children}{!movimiento && <Info aria-hidden="true" className="size-4 shrink-0 text-sky-300" />}
    </button>
    {open && <Modal label={label} onClose={() => setOpen(false)} className="flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm">
      <article className="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl border bg-slate-950 text-slate-100 shadow-2xl"
        style={{borderColor:color+"66", backgroundImage:`radial-gradient(ellipse at top left, ${color}30, transparent 75%)`}}>
        <header className="flex items-start gap-3 p-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl border bg-slate-950/70" style={{color,borderColor:color+"55"}}>
            {sprite ? <img alt="" src={sprite} className="size-9 object-contain [image-rendering:pixelated]"/> : <Icono className="size-6"/>}
          </span>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-bold uppercase tracking-widest" style={{color}}>{movimiento?"Movimiento":objeto?"Objeto":"Habilidad"}</span>
            <h3 className="break-words text-lg font-bold leading-tight">{label}</h3>
            {movimiento && <div className="mt-2 flex flex-wrap gap-1 text-xs font-semibold">
              <span className="rounded-full border px-2 py-1" style={moveTypeChipStyle(movimiento.typeApi)}>{movimiento.type}</span>
              <span className="rounded-full bg-slate-800 px-2 py-1">{movimiento.category}</span>
            </div>}
          </div>
          <button type="button" aria-label="Cerrar información" className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-800 hover:bg-slate-700" onClick={() => setOpen(false)}><X className="size-5"/></button>
        </header>
        {movimiento && <div className="mx-3 grid grid-cols-3 gap-1.5">
          {([[Flame,"Potencia",movimiento.basePower || "—"],[Crosshair,"Precisión",movimiento.accuracy ? movimiento.accuracy+"%" : "—"],[Layers,"PP",movimiento.pp || "—"]] as const).map(([Icon,titulo,valor])=>
            <div key={titulo} className="rounded-xl border border-slate-700/70 bg-slate-900/80 py-2 text-center">
              <Icon className="mx-auto size-4" style={{color}}/><span className="block text-xs text-slate-300">{titulo}</span>
              <strong className="text-lg tabular-nums">{valor}</strong>
            </div>)}
        </div>}
        {description && <p className="m-3 rounded-xl border border-white/10 bg-slate-900/70 p-3 text-sm leading-relaxed text-slate-100">{description}</p>}
      </article>
    </Modal>}
  </>;
}
