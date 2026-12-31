"use client";

// Los índices sirven para navegar; la persistencia usa IDs estables y migración v1 → v2.

import { useGuideGame } from "@/games/context";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { PanelZonas } from "./PanelZonas";
import { useCapturasGuia } from "./useCapturasGuia";
import { useNavegacionGuia } from "./useNavegacionGuia";
import { useGlobalSearchIndex } from "@/components/guia/useGlobalSearchIndex";
import { useGuideSprites } from "@/components/guia/useGuideSprites";
import { GlobalSearch } from "@/components/guia/globalSearch";
import { ZoneDetail } from "@/components/guia/zoneDetail";
import { categoriaBusqueda, type SectionRequest } from "./zona/zoneSections";
// La vista de mapa arrastra la librería `motion` (~45 KB) y solo se muestra
// cuando el usuario cambia a view === "mapa", así que se carga bajo demanda.
const ZoneMapImageView = dynamic(
  () => import("@/components/guia/zoneMapImageView").then((m) => m.ZoneMapImageView),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/60 py-24 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    ),
  }
);
import { GuiaHeader } from "@/components/guia/guiaHeader";
import { NextImportantBattle } from "@/components/guia/nextImportantBattle";

import { ListaPendientes } from "./listaPendientes";
import { EquipoGuia } from "./EquipoGuia";
import { usePartidaGuia } from "./usePartidaGuia";
import { CapturasNuzlocke } from "./capturasNuzlocke";
import { Toast } from "@/components/shared/Toast";
import { seccionPendiente, usePendientes } from "./usePendientes";
import { useGuideCollections } from "./useGuideCollections";

export default function GuiaPage() {
  const { guide } = useGuideGame();
  const partida = usePartidaGuia();
  const { zones, loading, error, nivel, setNivel, nuzlocke, localidades, ultima } = partida;
  const { isVisited, toggleVisited, visitedCount } = partida.visitas;
  const { search: globalSearch } = useGlobalSearchIndex(zones);
  const { getSpriteUrl } = useGuideSprites();
  const colecciones = useGuideCollections(zones);
  const { collection, paginasProgress, mtsProgress, nidosProgress, habitantesProgress } = colecciones;

  const pendientes = usePendientes(zones,collection);
  const [sectionRequest, setSectionRequest] = useState<SectionRequest | null>(null);

  const { mensajeCaptura, setMensajeCaptura, capturas } = useCapturasGuia(partida);
  const navegacion = useNavegacionGuia(partida, collection, pendientes);
  const {
    zonasReales, view, setView, irAZona, modo, lugares, setModo, activeIndex,
    zonaMostrada, indiceMostrado, setActiveZoneIndex, navigateByName,
    lugarActivo, posicionLugar, lugarVisitado, toggleLugarVisitado,
  } = navegacion;

  return (
    // `pantalla-segura` (globals.css): laterales e inferior respetando la
    // muesca y la barra de gestos del móvil. El superior lo pone Tailwind.
    <div className="min-h-screen [color-scheme:dark] [&_button:enabled]:cursor-pointer [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-sky-300 [&_summary:focus-visible]:outline-2 [&_summary:focus-visible]:outline-sky-300 pantalla-segura pt-2 sm:pt-4 bg-linear-to-b from-slate-900 via-[#041229] to-[#031022] text-slate-100">
      <Toast message={mensajeCaptura} onDismiss={setMensajeCaptura} />
      <div className="mx-auto w-full max-w-[1600px]">
        <GuiaHeader
          visitedCount={visitedCount}
          totalZones={zonasReales}
          view={view}
          onViewChange={setView}
          collection={{
            paginas: paginasProgress.checkedCount,
            mts: mtsProgress.checkedCount,
            nidos: nidosProgress.checkedCount,
            habitantes: habitantesProgress.checkedCount,
          }}
        >
          {!loading && !error && zones.length > 0 && (
            <GlobalSearch ultima={ultima < 0 ? null : {index: ultima, nombre: zones[ultima].zona}} onSearch={globalSearch} onSelect={(index, kind) => {
              irAZona(index);
              if (modo === "zonas" && !lugares.some(l => l.principal === index)) setModo("historia");
              requestAnimationFrame(() => document.getElementById("guide-zone-detail")?.scrollIntoView());
              setSectionRequest((previous) => ({ zoneId: zones[index].id, section: categoriaBusqueda(kind), sequence: (previous?.sequence ?? 0) + 1 }));
            }} />
          )}
        </GuiaHeader>

        <div className="mb-3 grid min-w-0 gap-2 lg:grid-cols-2 lg:items-start lg:gap-3">
          <div className="contents lg:grid lg:min-w-0 lg:gap-2">
            {guide.zones && <ListaPendientes
              entries={pendientes.entries}
              getSpriteUrl={getSpriteUrl}
              onRemove={pendientes.completar}
              onNavigate={(id, tipo) => {
                const index = zones.findIndex((zone) => zone.id === id);
                if (index < 0) return;
                irAZona(index);
                setSectionRequest((previous) => ({ zoneId: id, section: tipo ? seccionPendiente[tipo] : null, sequence: (previous?.sequence ?? 0) + 1 }));
                setModo("historia");
                setView("lista");
                requestAnimationFrame(() => document.getElementById("guide-zone-detail")?.scrollIntoView());
              }}
            />}

            {!loading && !error && (
              <CapturasNuzlocke isVisited={isVisited}
                lugares={localidades}
                zonas={zones}
                progreso={nuzlocke}
                onNavigate={(index) => {
                  irAZona(index);
                  setModo("zonas");
                  setView("lista");
                  requestAnimationFrame(() => document.getElementById("guide-zone-detail")?.scrollIntoView());
                }}
              />
            )}
          </div>
          {!loading && !error && (zones.length > 0 || !guide.zones) && <EquipoGuia partida={partida} />}
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700/50 bg-slate-900/40 py-24 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm">Cargando zonas…</span>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            No se pudo cargar la guía: {error}
          </div>
        )}

        {!loading && !error && zones.length > 0 && view === "mapa" && (
          <ZoneMapImageView
            zones={zones}
            activeZoneIndex={activeIndex}
            isVisited={isVisited}
            onSelect={(index) => {
              irAZona(index);
              setView("lista");
            }}
          />
        )}

        {!loading && !error && zones.length > 0 && view === "lista" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[min(30vw,320px)_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)] items-start">
            <PanelZonas partida={partida} navegacion={navegacion} colecciones={colecciones} getSpriteUrl={getSpriteUrl} />

            {/* Detail */}
            <section id="guide-zone-detail" className="relative overflow-hidden rounded-2xl border border-slate-700/50 bg-gradient-to-b from-slate-900/70 to-slate-950/70 p-2.5 min-w-0 sm:p-4 min-h-[500px] shadow-lg shadow-black/30">
              {/* Grid blueprint muy tenue, como en el hero del Builder */}
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.035]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(0deg,#7dd3fc 0,#7dd3fc 1px,transparent 1px,transparent 32px),repeating-linear-gradient(90deg,#7dd3fc 0,#7dd3fc 1px,transparent 1px,transparent 32px)",
                }}
              />
              <div className="relative">
                {zonaMostrada && (
                  <>
                    <NextImportantBattle
                      zones={zones}
                      activeIndex={activeIndex}
                      nivelF3={nivel}
                      cambiarNivel={setNivel}
                      partida={partida}
                      getSpriteUrl={getSpriteUrl}
                      onNavigate={irAZona}
                    />
                    {guide.profile === "z" && activeIndex === zones.findIndex(z => z.zona === "TALLER QUEMADO") && (
                      <button className="mb-4 w-full rounded-xl border border-sky-500/40 bg-sky-950/50 p-3 text-left text-sm text-sky-200"
                        onClick={() => irAZona(zones.findIndex(z => z.id === "zone-9ab7194c5fa44617878ffd1f4f262569"))}>
                        Continuar la historia → Novarte · 2ª visita<br />
                        <span className="text-slate-300">Alquimista Azoth Wolfram en la Academia. Las Catacumbas son opcionales.</span>
                      </button>
                    )}
                    <ZoneDetail
                      sectionRequest={sectionRequest}
                      zone={zonaMostrada}
                      zones={zones}
                      zoneIndex={indiceMostrado}
                      onNavigate={navigateByName}
                      onNavigateIndex={(idx) => setActiveZoneIndex(idx)}
                      // En Zonas, anterior/siguiente saltan al lugar de al lado,
                      // que puede estar veinte entradas más allá.
                      navegacion={
                        lugarActivo
                          ? {
                              anterior:
                                posicionLugar > 0
                                  ? {
                                      nombre: lugares[posicionLugar - 1].nombre,
                                      ir: () => setActiveZoneIndex(lugares[posicionLugar - 1].principal),
                                    }
                                  : null,
                              siguiente:
                                posicionLugar >= 0 && posicionLugar < lugares.length - 1
                                  ? {
                                      nombre: lugares[posicionLugar + 1].nombre,
                                      ir: () => setActiveZoneIndex(lugares[posicionLugar + 1].principal),
                                    }
                                  : null,
                            }
                          : undefined
                      }
                      onVerEnHistoria={(idx) => {
                        setActiveZoneIndex(idx);
                        setModo("historia");
                      }}
                      getSpriteUrl={getSpriteUrl}
                      // El botón de visitada pasa a ser del lugar entero: marca
                      // (o desmarca) todas sus visitas a la vez.
                      isVisited={lugarActivo ? () => lugarVisitado : isVisited}
                      onToggleVisited={lugarActivo ? toggleLugarVisitado : toggleVisited}
                      collection={collection}
                      pendientes={pendientes}
                      capturas={capturas}
                    />
                  </>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
