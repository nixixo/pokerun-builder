import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, List, Map as MapIcon, Sparkles, Users, Disc3, Egg, Compass } from "lucide-react";
import { POKEDEX_KEY } from "../team-builder/utils/constants";

import { COLLECTION_TOTALS } from "./collectionTotals";
import { ProgresoTransfer } from "./progresoTransfer";
import { OfflineGuia } from "./offlineGuia";

export function GuiaHeader({
  visitedCount,
  totalZones,
  view,
  onViewChange,
  collection,
  children, // slot para el buscador global (GlobalSearch), se renderiza a la derecha
}: {
  visitedCount: number;
  totalZones: number;
  view: "lista" | "mapa";
  onViewChange: (v: "lista" | "mapa") => void;
  // Conteos EN VIVO del progreso guardado por el usuario (mismos
  // valores que alimentan el resumen de Colección en el sidebar) —
  // no se recalculan acá para evitar que se desincronicen.
  collection: { paginas: number; mts: number; nidos: number; habitantes: number };
  children?: React.ReactNode;
}) {
  const pct = totalZones > 0 ? Math.round((visitedCount / totalZones) * 100) : 0;

  const statBadges = [
    {
      label: "Páginas",
      value: collection.paginas,
      total: COLLECTION_TOTALS.paginas,
      Icon: Sparkles,
      className: "border-violet-500/40 bg-violet-500/10 text-violet-300",
    },
    {
      label: "Habitantes",
      value: collection.habitantes,
      total: COLLECTION_TOTALS.habitantes,
      Icon: Users,
      className: "border-teal-500/40 bg-teal-500/10 text-teal-300",
    },
    {
      label: "MTs",
      value: collection.mts,
      total: COLLECTION_TOTALS.mts,
      Icon: Disc3,
      className: "border-indigo-500/40 bg-indigo-500/10 text-indigo-300",
    },
    {
      label: "Nidos Alfa",
      value: collection.nidos,
      total: COLLECTION_TOTALS.nidos,
      Icon: Egg,
      className: "border-rose-500/40 bg-rose-500/10 text-rose-300",
    },
  ];

  // Antes de volver al Builder, forzamos la pokédex activa a "Pokémon Z"
  // (la Guía es 100% de ese juego, no tiene sentido volver con otra dex
  // seleccionada). Guardamos en el mismo localStorage key que usa el
  // Builder para persistir la pokédex entre sesiones.
  function handleBackToBuilder() {
    try {
      localStorage.setItem(POKEDEX_KEY, "pokemon-z");
    } catch {
      // localStorage no disponible (SSR/modo privado): la navegación
      // sigue funcionando igual, solo no se fuerza la dex.
    }
  }

  return (
    <header className="mb-3 grid items-center gap-2 xl:grid-cols-[minmax(0,1fr)_auto] xl:gap-x-3">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:gap-3">
        <div className="col-start-1 row-start-1 flex items-center gap-1.5">
          <Image src="/logo.png" unoptimized alt="Pokerun Builder" width={48} height={48}
            className="size-8 shrink-0 object-contain sm:size-12"/>
          <h1 className="text-sm font-extrabold tracking-tight sm:text-lg lg:text-xl">PokeRun <span className="text-sky-300">Guía</span></h1>
        </div>
        <div className="col-start-1 col-end-3 row-start-2 mr-28 min-w-0 sm:mr-0 sm:flex-1">{children}</div>
          {/* Toggle lista / mapa — mismo patrón que el toggle simple/advanced del Builder */}
          <div className="col-start-2 row-start-1 ml-auto flex items-center rounded-xl border border-slate-700/60 bg-slate-900/70 p-0.5 gap-0.5 shrink-0">
            {([
              ["lista", List],
              ["mapa", MapIcon],
            ] as const).map(([mode, Icon]) => (
              <button
                key={mode}
                aria-pressed={view===mode}
                type="button"
                onClick={() => onViewChange(mode)}
                className={`flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold transition ${
                  view === mode ? "bg-sky-700 text-white shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{mode === "lista" ? "Lista" : "Mapa"}</span>
              </button>
            ))}
          </div>

          {/* GitHub / Discord — mismos íconos, mismo lugar y estilo que en BuilderHeader */}
          <div className="hidden lg:flex items-center gap-2">
            <a
              href="https://github.com/nixixo"
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub: nixixo"
              className="flex items-center justify-center h-7 w-7 rounded-full border border-slate-700/60 bg-slate-900/70 text-slate-400 transition hover:text-slate-100 hover:border-slate-500"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.09 3.29 9.4 7.86 10.93.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.4-5.25 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A10.52 10.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
            </a>
            <a
              href="https://discord.com/users/436280183977279500"
              target="_blank"
              rel="noopener noreferrer"
              title="Discord: .nixixo"
              className="flex items-center justify-center h-7 w-7 rounded-full border border-slate-700/60 bg-slate-900/70 text-slate-400 transition hover:text-slate-100 hover:border-slate-500"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.45.87-.61 1.26a18.27 18.27 0 0 0-5.48 0 12.6 12.6 0 0 0-.62-1.26.08.08 0 0 0-.08-.04c-1.7.29-3.36.8-4.89 1.52a.07.07 0 0 0-.03.03C.53 8.6-.32 12.7.1 16.76a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 6 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.23-2a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1 0-.13c.13-.09.25-.19.37-.28a.07.07 0 0 1 .08 0c3.93 1.79 8.18 1.79 12.06 0a.07.07 0 0 1 .08 0c.12.1.24.19.37.28a.08.08 0 0 1 0 .13c-.6.35-1.22.65-1.87.9a.08.08 0 0 0-.04.11c.36.7.78 1.37 1.23 2a.08.08 0 0 0 .08.03 19.84 19.84 0 0 0 6.01-3.03.08.08 0 0 0 .03-.06c.5-4.7-.83-8.76-3.5-12.36a.06.06 0 0 0-.03-.03ZM8.02 14.34c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z" />
              </svg>
            </a>
          </div>

          {/* Volver al Builder — fuerza la pokédex a "Pokémon Z" antes de navegar */}
          <Link
            href="/"
            aria-label="Builder de Pokémon Z"
            onClick={handleBackToBuilder}
            className="col-start-2 row-start-2 ml-auto flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/70 px-3 py-1.5 text-slate-300 transition hover:border-sky-500/50 hover:text-sky-300 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span className="text-xs font-semibold">Builder</span>
          </Link>
      </div>
      <div className="grid grid-cols-[1fr_1.15fr_0.95fr] gap-1.5 sm:flex sm:justify-end sm:gap-2">
        <OfflineGuia />
        <ProgresoTransfer />
      </div>
      <section aria-label="Progreso de Pokémon Z" className="col-span-full grid items-center gap-3 rounded-2xl border border-sky-800/60 bg-linear-to-br from-sky-950 via-slate-900 to-slate-950 p-3 lg:grid-cols-[1fr_2fr] lg:gap-6 lg:px-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Compass className="size-4 text-sky-300"/> Zonas exploradas
            <span className="ml-auto whitespace-nowrap tabular-nums text-slate-300">{visitedCount}/{totalZones}</span>
            <span className="text-emerald-300">{pct}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700">
            <div className="h-full rounded-full bg-emerald-400" style={{width:pct+"%"}}/>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {statBadges.map(({label,value,total,Icon,className})=>(
            <span key={label} className={`flex flex-wrap items-center gap-x-1.5 rounded-lg border px-1.5 py-1.5 text-xs font-medium ${className}`}>
              <Icon className="size-3.5 shrink-0 max-[350px]:hidden"/>{label}
              <strong className="ml-auto tabular-nums text-slate-100">{value}/{total}</strong>
            </span>
          ))}
        </div>
      </section>
    </header>
  );
}
