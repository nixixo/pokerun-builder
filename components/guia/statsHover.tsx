import { dialogoGuia, fichaGuia } from "./Interfaz";
import { useRef, useState } from "react";
import { Modal } from "../shared/Modal";
import { Info, X } from "lucide-react";
import type { SpeciesInfo } from "./useSpeciesData";

type Stats = NonNullable<SpeciesInfo["stats"]>;

const FILAS: { key: keyof Stats; label: string }[] = [
  { key: "HP", label: "PS" },
  { key: "ATK", label: "Ataque" },
  { key: "DEF", label: "Defensa" },
  { key: "SP.ATK", label: "At. Esp." },
  { key: "SP.DEF", label: "Def. Esp." },
  { key: "SPE", label: "Velocidad" },
];

// La barra se mide contra 200, no contra el máximo real del juego (255 de
// Blissey): con 255 casi todo queda en un tercio del ancho y las diferencias
// que importan — entre un 70 y un 110 — dejan de verse.
const ESCALA = 200;
const ANCHO = 212;
const ALTO_APROX = 204; // solo para decidir si abre hacia arriba o hacia abajo

/** Verde alto, ámbar medio, rojo bajo: el color solo, sin número, ya ordena. */
function colorStat(valor: number): string {
  if (valor >= 120) return "#34d399";
  if (valor >= 90) return "#a3e635";
  if (valor >= 65) return "#fbbf24";
  return "#f87171";
}

export function StatsHover({ stats, nombre, children }: { nombre:string; stats: Stats | null; children: React.ReactNode }) {
  const anclaRef = useRef<HTMLButtonElement>(null);
  const [abierto, ver] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const abrir = () => {
    const r = anclaRef.current?.getBoundingClientRect();
    if (!r) return;
    const arriba = r.top - ALTO_APROX - 6;
    setPos({
      // Arriba si cabe; si no, debajo del nombre. Y sin salirse por los lados,
      // que en la columna de la derecha se iba fuera de la ventana.
      top: arriba > 8 ? arriba : r.bottom + 6,
      left: Math.min(Math.max(8, r.left), window.innerWidth - ANCHO - 8),
    });
  };

  if (!stats) return <>{children}</>;

  const total = FILAS.reduce((suma, f) => suma + (stats[f.key] ?? 0), 0);

  const barras = <>
          {FILAS.map((f) => {
            const valor = stats[f.key] ?? 0;
            return (
              <span key={f.key} className="mb-2 flex items-center gap-1.5 last:mb-0">
                <span className="w-16 shrink-0 text-xs text-slate-300">{f.label}</span>
                <span className="w-6 shrink-0 text-right text-[12px] font-bold tabular-nums text-slate-200">{valor}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${Math.min(100, (valor / ESCALA) * 100)}%`, backgroundColor: colorStat(valor) }}
                  />
                </span>
              </span>
            );
          })}
          <span className="mt-1.5 flex items-center justify-between border-t border-slate-800 pt-1.5 text-xs text-slate-300">
            Total
            <span className="text-[12px] font-bold tabular-nums text-slate-300">{total}</span>
          </span>
  </>;
  return <>
    <button type="button" ref={anclaRef} aria-label={`Estadísticas de ${nombre}`} aria-haspopup="dialog"
      onPointerEnter={e=>{if(e.pointerType==="mouse") abrir();}}
      onPointerLeave={()=>setPos(null)}
      onClick={()=>{setPos(null);ver(true);}}
      className="inline-flex min-h-10 min-w-0 items-center gap-1 rounded-lg text-left hover:bg-sky-900/30">
      {children}<Info aria-hidden="true" className="size-4 shrink-0 text-sky-300"/>
    </button>
    {pos && !abierto && <span aria-hidden="true" className="pointer-events-none fixed z-50 block rounded-xl border border-slate-700 bg-slate-950 p-3 shadow-xl"
      style={{top:pos.top,left:pos.left,width:ANCHO}}>{barras}</span>}
    {abierto && <Modal label={`Estadísticas de ${nombre}`} onClose={()=>ver(false)} className={dialogoGuia}>
      <article className={`${fichaGuia} border-sky-700/60 p-4`}>
        <header className="mb-4 flex items-center justify-between gap-2">
          <div><p className="text-xs font-semibold text-sky-300">Estadísticas base</p>
            <h3 className="text-lg font-bold">{nombre}</h3></div>
          <button type="button" aria-label="Cerrar información" className="grid size-11 place-items-center rounded-xl bg-slate-800 hover:bg-slate-700" onClick={()=>ver(false)}><X className="size-5"/></button>
        </header>
        {barras}
      </article>
    </Modal>}
  </>;
}
