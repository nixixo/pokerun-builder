import { useState, type ReactNode } from "react";
import { Info, X } from "lucide-react";
import { Modal } from "../shared/Modal";

export function HoverDescription({ description, children, label }: {
  description: string | null;
  children: ReactNode;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  if (!description) return <>{children}</>;
  return <>
    <button type="button" title={description} aria-label={`Información de ${label}`}
      onClick={() => setOpen(true)}
      className="inline-flex min-h-9 max-w-full items-center gap-1 rounded-md text-left hover:bg-sky-900/30 focus-visible:outline-2 focus-visible:outline-sky-400">
      {children}<Info aria-hidden="true" className="size-4 shrink-0 text-sky-300" />
    </button>
    {open && <Modal label={label} onClose={() => setOpen(false)} className="flex items-center justify-center bg-slate-950/80 p-4">
      <div className="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 text-base text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-bold text-sky-200">{label}</h3>
          <button type="button" aria-label="Cerrar información" className="rounded-xl bg-slate-800 p-3" onClick={() => setOpen(false)}><X className="size-5" /></button>
        </div>
        <p className="mt-3 font-normal leading-relaxed">{description}</p>
      </div>
    </Modal>}
  </>;
}
