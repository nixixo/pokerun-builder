import { campoGuia } from "./Interfaz";
import { EstadoVacio } from "../shared/EstadoVacio";
import { Search, FlaskConical, Disc, Sparkles, UserPlus, BookOpen, MapPin, History } from "lucide-react";
import { FilterCheckbox } from "@/components/shared/booleanControls";
import { ChipOpcional } from "./zona/opcional";
import { useGuideGame } from "@/games/context";
import { totalsFor } from "./collectionTotals";
import { nombreZona } from "./formato";
import { fusionarLugar } from "./lugares";
import { useItemSprites } from "./useItemSprites";
import { AvisoPorMarcar, CollectionRow, EtiquetaFila, ZoneBadgeDots } from "./FilasZona";
import type { CollectionFilterKey } from "./filtrosZona";
import type { Modo, NavegacionGuia } from "./useNavegacionGuia";
import type { Partida } from "./usePartidaGuia";
import type { useGuideCollections } from "./useGuideCollections";
import type { useGuideSprites } from "./useGuideSprites";

const MODOS: { key: Modo; label: string; icon: React.ComponentType<{ className?: string }>; title: string }[] = [
  {
    key: "historia",
    label: "Historia",
    icon: History,
    title: "El orden de la guía: cada visita a un sitio es su propia entrada.",
  },
  {
    key: "zonas",
    label: "Zonas",
    icon: MapPin,
    title: "Agrupa partes contiguas de un lugar y separa los regresos.",
  },
];

const COLLECTION_FILTERS: {
  key: CollectionFilterKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
  hoverClass: string;
}[] = [
  {
    key: "paginas",
    label: "Páginas",
    icon: FlaskConical,
    activeClass: "border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-300",
    hoverClass: "hover:border-fuchsia-400/40 hover:bg-fuchsia-500/10 hover:text-fuchsia-300",
  },
  {
    key: "mts",
    label: "MTs",
    icon: Disc,
    activeClass: "border-sky-400/60 bg-sky-500/15 text-sky-300",
    hoverClass: "hover:border-sky-400/40 hover:bg-sky-500/10 hover:text-sky-300",
  },
  {
    key: "nidos",
    label: "Nidos",
    icon: Sparkles,
    activeClass: "border-orange-400/60 bg-orange-500/15 text-orange-300",
    hoverClass: "hover:border-orange-400/40 hover:bg-orange-500/10 hover:text-orange-300",
  },
  {
    key: "habitantes",
    label: "Habitantes",
    icon: UserPlus,
    activeClass: "border-indigo-400/60 bg-indigo-500/15 text-indigo-300",
    hoverClass: "hover:border-indigo-400/40 hover:bg-indigo-500/10 hover:text-indigo-300",
  },
];


export function PanelZonas({ partida, navegacion, colecciones, getSpriteUrl }: {
  partida: Partida;
  navegacion: NavegacionGuia;
  colecciones: ReturnType<typeof useGuideCollections>;
  getSpriteUrl: ReturnType<typeof useGuideSprites>["getSpriteUrl"];
}) {
  const totals = totalsFor(useGuideGame().guide);
  const { zones, visitas: { isVisited } } = partida;
  const { paginasProgress, mtsProgress, nidosProgress, habitantesProgress } = colecciones;
  const { zonaMostrada, modo, setModo, lugares, indiceMostrado, setActiveZoneIndex, activeIndex } = navegacion;
  const {
    mobileNavOpen, setMobileNavOpen, search, setSearch, activeFilters, toggleFilter,
    soloVisitadasIncompletas, setSoloVisitadasIncompletas, lugaresFiltrados,
    filteredZones, listaRef, activoRef, porMarcar,
  } = navegacion.panel;
  const { getItemSidebarCategory } = useItemSprites();

  return (
    <aside className={`relative rounded-2xl border border-slate-700/50 bg-gradient-to-b from-slate-900/80 to-slate-950/80 p-3.5 flex flex-col overflow-hidden shadow-lg shadow-black/30 md:sticky md:top-4 md:max-h-[calc(100vh-32px)] ${mobileNavOpen ? "max-h-[85dvh] md:max-h-[calc(100vh-32px)]" : "max-h-[60px] md:max-h-[calc(100vh-32px)]"}`}>
      {/* Marcas de esquina, detalle HUD */}
      <span className="pointer-events-none absolute left-2.5 top-2.5 h-2.5 w-2.5 border-l border-t border-sky-500/40" />
      <span className="pointer-events-none absolute right-2.5 top-2.5 h-2.5 w-2.5 border-r border-t border-sky-500/40" />

      <button type="button" aria-expanded={mobileNavOpen} aria-controls="guide-navigation" onClick={() => setMobileNavOpen((open) => !open)} className="flex min-h-8 items-center justify-between gap-2 text-left text-sm font-semibold text-slate-300 md:hidden">
        <span className="flex min-w-0 items-center gap-2"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400 shadow-[0_0_5px_#38bdf8]" /><span className="truncate">Guía: {nombreZona(zonaMostrada?.zona ?? "Explorar zonas")}</span></span>
        <span className="text-xs font-medium tracking-normal text-sky-300">{mobileNavOpen ? "Cerrar" : "Explorar"}</span>
      </button>
      <div id="guide-navigation" className={`${mobileNavOpen ? "flex" : "hidden"} min-h-0 flex-col overflow-y-auto md:flex`}>
      <h2 className="mb-2.5 hidden items-center gap-2 text-sm font-semibold text-slate-400 md:flex">
        <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_5px_#38bdf8]" />
        Guía
      </h2>
      {/* Historia = el recorrido tal cual, con sus vueltas. Zonas = cada
          sitio una vez, con todo lo suyo junto. Mismos datos, dos ejes. */}
      <div className="mb-2.5 flex rounded-xl border border-slate-700/60 bg-slate-950/60 p-1">
        {MODOS.map(({ key, label, icon: Icon, title }) => {
          const activo = modo === key;
          return (
            <button
              key={key}
              type="button"
              title={title}
              aria-pressed={activo}
              onClick={() => setModo(key)}
              className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition ${
                activo
                  ? "bg-sky-700 text-white shadow"
                  : "text-slate-400 hover:text-slate-300"
              }`}
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          );
        })}
      </div>
      <div className="relative mb-2.5">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label={modo === "zonas" ? "Buscar lugar" : "Buscar zona"}
          placeholder="Buscar zona…"
          className={campoGuia}
        />
      </div>
      <div className="mb-2.5 grid grid-cols-2 gap-1.5">
        {COLLECTION_FILTERS.filter(f => totals[f.key] > 0).map(({ key, label, icon: Icon, activeClass, hoverClass }) => {
          const active = activeFilters.has(key);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => toggleFilter(key)}
              className={`flex min-h-10 items-center justify-center gap-1 rounded-lg border px-1 py-1 text-xs font-medium transition ${
                active ? activeClass : `border-slate-700/60 text-slate-400 ${hoverClass}`
              }`}
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          );
        })}
      </div>
      <div className="mb-2">
        <FilterCheckbox checked={soloVisitadasIncompletas} onChange={setSoloVisitadasIncompletas}>
          Visitadas con pendientes
        </FilterCheckbox>
      </div>
      <p className="mb-2 text-sm text-slate-400">
        {modo === "zonas"
          ? `Mostrando ${lugaresFiltrados.length} de ${lugares.length} lugares`
          : `Mostrando ${filteredZones.length} de ${zones.length}`}
      </p>
      <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-700/60 to-transparent mb-2" />
      <div
        ref={listaRef}
        className="h-[38dvh] min-h-44 shrink-0 space-y-1 overflow-y-auto overscroll-contain pr-1 md:h-[45vh]"
      >
        {(modo === "zonas" ? lugaresFiltrados.length : filteredZones.length) === 0 && (
          <EstadoVacio titulo={soloVisitadasIncompletas ? "No hay zonas visitadas con pendientes para estos filtros." : "Sin zonas para estos filtros"}/>
        )}
        {modo === "zonas" &&
          lugaresFiltrados.map((lugar) => {
            const isActive = lugar.principal === indiceMostrado;
            const fusionada = fusionarLugar(zones, lugar);
            const visitado = lugar.entradas.every((i) => isVisited(zones[i].id));
            return (
              <button
                key={lugar.clave}
                ref={isActive ? activoRef : undefined}
                type="button"
                onClick={() => { setActiveZoneIndex(lugar.principal); setMobileNavOpen(false); }}
                className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-sm transition ${
                  isActive
                    ? "border-sky-400/50 bg-sky-500/10 text-white shadow-[inset_2px_0_0_0_#38bdf8]"
                    : "border-transparent text-slate-300 hover:bg-slate-800/40 hover:text-slate-100"
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <AvisoPorMarcar tipos={[...new Set(lugar.entradas.flatMap((i) => porMarcar[i]))]} />
                  <EtiquetaFila nombre={lugar.nombre} zone={fusionada} getSpriteUrl={getSpriteUrl} />
                  {/* Cuántas veces pasa la historia por aquí. Es lo que
                      explica que este sitio traiga más cosas de las que
                      se ven en la primera visita. */}
                  {lugar.entradas.length > 1 && (
                    <span
                      title={`La guía pasa ${lugar.entradas.length} veces por aquí.`}
                      className="shrink-0 rounded-full border border-slate-600/50 bg-slate-800/50 px-1.5 text-[12px] font-bold tabular-nums text-slate-400"
                    >
                      ×{lugar.entradas.length}
                    </span>
                  )}
                  {fusionada.opcional && <ChipOpcional />}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <ZoneBadgeDots zone={fusionada} visited={visitado} getItemSidebarCategory={getItemSidebarCategory} />
                </span>
              </button>
            );
          })}
        {modo === "historia" &&
          filteredZones.map(({ z, index }) => {
          const isActive = index === activeIndex;
          return (
            // Un arco no es un sitio al que se pueda ir, así que deja de
            // ser un botón: es un separador de capítulo, con la
            // instrucción de a dónde toca ir escrita ahí mismo. Su
            // contenido no se pierde — la batalla importante que hay
            // dentro del arco Yveltal sigue llegando por el banner, que
            // navega por índice.
            z.separador === "acto" ? (
              // Un ACTO parte la historia en tres. Pesa más que un arco
              // (medio juego contra un capítulo del final), así que se
              // pinta como una regla de ancho completo en vez de un
              // rótulo: es la división más grande que hay en la lista.
              <div
                key={index}
                className="flex items-center gap-2 px-2.5 pb-2 pt-5 select-none"
              >
                <span className="h-px flex-1 bg-linear-to-r from-transparent to-slate-600/70" />
                <span className="shrink-0 text-[13px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  {nombreZona(z.zona).replace(/^Comienzo del\s+/i, "")}
                </span>
                <span className="h-px flex-1 bg-linear-to-l from-transparent to-slate-600/70" />
              </div>
            ) : z.arco ? (
              <div
                key={index}
                className="flex flex-col gap-0.5 px-2.5 pb-1.5 pt-3 text-amber-300/70"
              >
                <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.12em]">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{nombreZona(z.zona)}</span>
                  <span className="ml-auto shrink-0 text-[11px] font-semibold tracking-normal text-amber-400/60">
                    Arco
                  </span>
                </span>
                {z.notas_generales.map((n, i) => (
                  <span key={i} className="text-[13px] leading-snug text-slate-400">
                    {n}
                  </span>
                ))}
              </div>
            ) : (
            <button
              key={index}
              ref={isActive ? activoRef : undefined}
              type="button"
              onClick={() => { setActiveZoneIndex(index); setMobileNavOpen(false); }}
              className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-sm transition ${
                isActive
                  ? "border-sky-400/50 bg-sky-500/10 text-white shadow-[inset_2px_0_0_0_#38bdf8]"
                  : "border-transparent text-slate-300 hover:bg-slate-800/40 hover:text-slate-100"
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <AvisoPorMarcar tipos={porMarcar[index]} />
                {/* Las zonas de dentro de un arco van sangradas con un
                    raíl a la izquierda, para que se lea la pertenencia
                    sin tener que repetir el nombre del arco en cada
                    una. */}
                {z.arcoDe && <span className="ml-1 h-4 w-px shrink-0 bg-amber-400/30" />}
                <EtiquetaFila nombre={nombreZona(z.zona)} zone={z} getSpriteUrl={getSpriteUrl} />
                {z.opcional && <ChipOpcional />}
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <ZoneBadgeDots zone={z} visited={isVisited(z.id)} getItemSidebarCategory={getItemSidebarCategory} />
              </span>
            </button>
            )
          );
        })}
      </div>

      {Object.values(totals).some(n => n > 0) && (
      <div className="mt-3 shrink-0 border-t border-slate-800/70 pt-3 space-y-2.5">
        <h3 className="mb-1 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-[0.15em] text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_5px_#34d399]" />
          Colección
        </h3>
        {totals.paginas > 0 && <CollectionRow
          icon={FlaskConical}
          label="Páginas de alquimia"
          color="text-fuchsia-400"
          count={paginasProgress.checkedCount}
          total={totals.paginas}
        />}
        {totals.mts > 0 && <CollectionRow
          icon={Disc}
          label="MTs"
          color="text-sky-400"
          count={mtsProgress.checkedCount}
          total={totals.mts}
        />}
        {totals.nidos > 0 && <CollectionRow
          icon={Sparkles}
          label="Nidos Alfa"
          color="text-orange-400"
          count={nidosProgress.checkedCount}
          total={totals.nidos}
        />}
        {totals.habitantes > 0 && <CollectionRow
          icon={UserPlus}
          label="Habitantes Acrílico"
          color="text-indigo-400"
          count={habitantesProgress.checkedCount}
          total={totals.habitantes}
        />}
      </div>)}
      </div>
    </aside>
  );
}
