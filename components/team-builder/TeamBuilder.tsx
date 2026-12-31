"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type {
  BaseStats,
  SavedTeam,
  AvailablePokemon,
  Lang,
} from "./types";

import {
  CUSTOM_ABILITY_EN_NAMES,
  VIEW_MODE_KEY,
  POKEDEX_KEY,
  FAKEMON_MODE_KEY,
  MAX_PLANTILLAS,
} from "./utils/constants";
import { battleSlot } from "@/components/shared/combate/gameEffects";
import { GameContext } from "@/games/context";
import { capabilities, getGame, POKEDEX_OPTIONS, type PokedexId } from "./data/gameRegistry";
import { normalizeTypeToApi } from "./utils/stringNormalization";
import { defaultCatalogRules } from "./data/catalogRules";
import { formatForDisplay } from "./utils/typeHelpers";
import { getTypeName, UI } from "./utils/i18n";
import { STAT_LABELS, STAT_NAMES_I18N, STAT_ORDER, getStatColor } from "./utils/stats";
import { codecBooleano, codecTexto, useHidratado, usePreferenciaLocal } from "@/components/shared/preferenciaLocal";

import dynamic from "next/dynamic";

import { DragGhostPortal } from "./components/panels/DragGhostPortal";
import { BuilderHeader } from "./components/panels/BuilderHeader";
import { WhoToReplacePanel } from "./components/panels/WhoToReplacePanel";
import { AdvancedDashboardRow } from "./components/panels/AdvancedDashboardRow";
import { RecommendationsPanel } from "./components/panels/RecommendationsPanel";
import { TeamAnalysisPanel } from "./components/panels/TeamAnalysisPanel";
import { TeamGrid } from "./components/panels/TeamGrid";

// Modales: arrancan cerrados y muchos usuarios no los abren nunca, así que su
// código se pide recién la primera vez que se montan en vez de viajar en el
// bundle inicial. Los tres se renderizan bajo una condición, que es lo que
// dispara la carga del chunk.
//
// `ssr: false` es lo que hace efectivo el code-splitting acá: con el default
// (ssr: true) Next tiene que dejar el módulo disponible para hidratar el
// render del servidor, y el código termina igual en el chunk inicial. Como
// estos modales dependen de estado de cliente que arranca cerrado, nunca
// forman parte del HTML del servidor y no hay nada que perder.
const SpriteEditorModal = dynamic(
  () => import("./components/SpriteEditorModal").then((m) => m.SpriteEditorModal),
  { ssr: false }
);
const ItemsBrowserModal = dynamic(
  () => import("./components/ItemsBrowserModal").then((m) => m.ItemsBrowserModal),
  { ssr: false }
);
const SavedTeamsModal = dynamic(
  () => import("./components/panels/SavedTeamsModal").then((m) => m.SavedTeamsModal),
  { ssr: false }
);
const FakemonConfigModal = dynamic(
  () => import("./components/FakemonConfigModal").then((m) => m.FakemonConfigModal),
  { ssr: false }
);

import { useStaticPokeData } from "./data/staticPokeData";
import { BuilderChromeProvider } from "./context/BuilderChromeContext";
import { SlotSearchProvider } from "./context/SlotSearchContext";

import { useTeamEditor } from "./hooks/useTeamEditor";
import { useRecommendationSprites } from "./hooks/useRecommendationSprites";
import { useStandardCatalogs } from "./hooks/useStandardCatalogs";
import { useGameCatalog } from "./hooks/useGameCatalog";
import { getGameCatalog } from "./data/gameCatalog";
import { useItemsFilter } from "./hooks/useItemsFilter";
import { useAbilityFilter } from "./hooks/useAbilityFilter";
import { useDragDrop } from "./hooks/useDragDrop";
import { useSpriteEditor } from "./hooks/useSpriteEditor";
import { useRecommendationBox } from "./hooks/useRecommendationBox";
import { useRecommendations } from "./hooks/useRecommendations";
import { useTeamAnalysis } from "./hooks/useTeamAnalysis";
import { useTeamSummary } from "./hooks/useTeamSummary";

const CODEC_POKEDEX = codecTexto(POKEDEX_OPTIONS.map((p) => p.id));
const CODEC_VISTA = codecTexto(["simple", "advanced"] as const);

const badgeClass = (type: string) =>
  `type-badge type-${type.replace(/\s+/g, "-").toLowerCase()}`;

export default function TeamBuilder() {
  // El equipo se pinta solo en cliente: sus datos salen de localStorage, que en
  // el servidor no existe.
  const isMounted = useHidratado();
  const [lang, setLang] = useState<Lang>("es");
  const [activePokedex, setActivePokedex] = usePreferenciaLocal<PokedexId>(
    POKEDEX_KEY,
    "standard",
    CODEC_POKEDEX
  );

  const [pokedexDropdownOpen, setPokedexDropdownOpen] = useState(false);
  const pokedexDropdownRef = useRef<HTMLDivElement>(null);
  const activeGame = getGame(activePokedex);
  const catalog = getGameCatalog(activePokedex);
  const catalogRules = activeGame.source === "catalog" ? activeGame.rules ?? defaultCatalogRules : undefined;
  const catalogData = useGameCatalog(catalog);
  const { pokemon: pokemonZData, moves: movesZData, abilities: abilitiesZDescData } = catalogData;
  // Catálogo de objetos del buscador del header: carga, mapa de "útiles en
  // combate" y estado del modal/filtros, todo en useItemsFilter.
  const {
    itemsData,
    itemsCombatUseful,
    itemsModalOpen,
    openItemsModal,
    closeItemsModal,
    itemsSearch,
    setItemsSearch,
    itemsOnlyZ,
    toggleItemsOnlyZ,
    itemsOnlyCombat,
    toggleItemsOnlyCombat,
    itemsHideBerries,
    toggleItemsHideBerries,
  } = useItemsFilter(activePokedex);
  const { movesStandardData, abilitiesStandardData, moveEsMap, moveEsDisplay } = useStandardCatalogs();
  const activeMoves = catalog ? movesZData : movesStandardData;
  const t = UI[lang];
  // useCallback: `tn` es parte de BuilderChromeContext. Si su identidad
  // cambiara en cada render, el contexto se invalidaría en cada render y
  // todos los paneles memoizados volverían a renderizar igual — es decir, el
  // contexto no serviría de nada.
  const tn = useCallback((apiKey: string) => getTypeName(apiKey, lang), [lang]);
  // Modo de vista: "simple" para usuarios casuales (oculta detalle técnico),
  // "advanced" muestra absolutamente todo (comportamiento original de la app).
  // Se persiste en localStorage para recordar la preferencia entre visitas.
  const [viewMode, setViewMode] = usePreferenciaLocal(VIEW_MODE_KEY, "simple", CODEC_VISTA);
  const isAdvanced = viewMode === "advanced";

  // Aquí vivía un apaño de ~20 líneas: un useRef para saltarse la PRIMERA
  // ejecución del efecto que persistía la pokédex, porque en ese mismo montaje
  // el efecto que la LEÍA todavía no había aplicado su setState — y escribir en
  // ese instante pisaba el valor bueno con el default ("standard"), justo al
  // volver de la Guía en modo Pokémon Z.
  //
  // Con usePreferenciaLocal esa ventana no existe: no hay un render en el que
  // el estado valga el default mientras en localStorage hay otra cosa.

  // Interruptor maestro: muestra/oculta los checks de "Fakemon" (por Pokémon)
  // y "Movimiento inventado" (por ataque) en toda la sección Mi Equipo, para
  // no saturar visualmente cuando no se están usando fakemon.
  const [fakemonModeOn, setFakemonModeOn] = usePreferenciaLocal(
    FAKEMON_MODE_KEY,
    false,
    codecBooleano
  );
  const { data: staticData, loading: loadingStaticData } = useStaticPokeData();
  const {
    allTypes,
    typeRelations,
    pokemonNames: pokemonList,
    moveNames: moveList,
    abilityDisplayNames: abilityEnDisplayNames,
    allPokemonData: allPokemonCore,
    speciesWithEvolution,
  } = staticData;
  const loadingRelations = loadingStaticData;
  const loadingAllPokemonData = loadingStaticData;

  // useCallback: `abilityModalEntries` (useAbilityFilter) lo tiene como
  // dependencia de un useMemo que mapea cientos de habilidades. Sin una
  // identidad estable ese memo se recalculaba en CADA render — es decir, en
  // cada tecla tipeada en cualquier buscador de la página.
  const getAbilityDisplayName = useCallback((esName: string): string => {
    if (lang === "es") return esName;
    const entry = abilitiesZDescData[esName];
    if (entry?.nameEnDisplay) return entry.nameEnDisplay;
    if (CUSTOM_ABILITY_EN_NAMES[esName]) return CUSTOM_ABILITY_EN_NAMES[esName];
    const nameEn = entry?.nameEn;
    if (nameEn && abilityEnDisplayNames[nameEn]) return abilityEnDisplayNames[nameEn];
    return esName;
  }, [lang, abilitiesZDescData, abilityEnDisplayNames]);

  const [toast, setToast] = useState<string | null>(null); // notificación flotante estilo la página (reemplaza los alert() feos del navegador)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // useCallback: lo consumen callbacks memoizados (addCandidateToTeam y
  // familia); solo toca un setter y un ref, así que no tiene dependencias.
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const {
    team, setTeam, updateSlot, swapMoves, swapSlots, setSlotManualRole,
    savedTeams, saveCurrentTeamAs, deleteSavedTeam, overwriteSavedTeam,
    loadSavedTeamRaw, cancelPending, moveFilter, getMoveLearnBadge,
    slotSearchValue, clearDrafts,
  } = useTeamEditor({
    activePokedex, lang, catalog, catalogRules, pokemonZData, movesZData,
    pokemonList, moveList, moveEsDisplay, showToast,
  });
  const { setPokemonOpen, setMoveOpen, selectPokemonSuggestion } = slotSearchValue;
  const [showPlantillas, setShowPlantillas] = useState(false);
  const [plantillaDraftName, setPlantillaDraftName] = useState("");
  const [savingNew, setSavingNew] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  /** Wrapper: usa el nombre en borrador de la UI y limpia el form de "nueva plantilla" al guardar. */
  const saveCurrentTeam = () => {
    saveCurrentTeamAs(plantillaDraftName);
    setPlantillaDraftName("");
    setSavingNew(false);
  };

  /** Wrapper: además de cargar el equipo, cierra el panel de plantillas. */
  const loadSavedTeam = (saved: SavedTeam) => {
    cancelPending();
    loadSavedTeamRaw(saved);
    setShowPlantillas(false);
  };

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      const target = event.target as Node;
      // El dropdown de movimientos se renderiza vía createPortal en
      // document.body (para poder posicionarse "fixed" y escapar overflows),
      // así que queda fuera de rootRef. Sin este chequeo, cualquier mousedown
      // ahí adentro —incluido arrastrar su propio scrollbar— se detectaba
      // como "click afuera" y cerraba el dropdown al instante.
      if ((target as HTMLElement)?.closest?.("[data-move-dropdown]")) return;
      if (rootRef.current && !rootRef.current.contains(target)) {
        setPokemonOpen((prev) => prev.map(() => false));
        setMoveOpen((prev) => prev.map((arr) => arr.map(() => false)));
      }
      if (pokedexDropdownRef.current && !pokedexDropdownRef.current.contains(target)) {
        setPokedexDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [setPokemonOpen, setMoveOpen]);

  // ── Modal "Configurar Fakemon" (tipos/stats/sprite + editor de encuadre) ──
  // El objeto entero viaja a FakemonConfigModal; aquí solo se sacan los pocos
  // valores que usa el propio TeamBuilder (abrir el modal y el editor de
  // encuadre). Antes se desestructuraban los 26, la mayoría solo para volver a
  // pasarlos al JSX del modal que vivía más abajo.
  const spriteEditor = useSpriteEditor(team, updateSlot, pokemonList);
  const {
    configSlotIndex,
    openFakemonConfig,
    spriteEditorOpen,
    spriteEditorSrc,
    editorTransform,
    handleSpriteEditorSave,
    handleSpriteEditorCancel,
  } = spriteEditor;

  // ── Drag & drop (slots del equipo + movimientos de un slot) ──────────────
  const {
    dragFromIdx,
    dragOverIdx,
    dragPointerPos,
    teamCardRefs,
    dragGhostEl,
    dragGhostSize,
    dragGrabOffset,
    captureSlotRects,
    startSlotDrag,
    dragMoveFrom,
    moveDragOverIdx,
    handleMoveDragStart,
    handleMoveDragEnd,
    handleMoveDragOver,
    handleMoveDrop,
  } = useDragDrop(team, swapSlots, swapMoves);

  const effects = activeGame.guide?.effects;
  const battleTeam = useMemo(() => effects ? team.map(s => battleSlot(s, effects)) : team, [team, effects]);
  // ─── Análisis del equipo por tipos ──────────────────────────────────────
  // Debilidades y resistencias compartidas, cobertura ofensiva, qué tipo
  // convendría añadir, movimientos repetidos y quién aporta menos. Eran ~360
  // líneas de useMemo aquí mismo; ahora en hooks/useTeamAnalysis.ts.
  const {
    analysis,
    typeAddSuggestions,
    coverage,
    teamContribution,
    attackSuggestions,
    weakCoverageSuggestion,
    moveTypeRedundancy,
    sharedWeaknesses,
  } = useTeamAnalysis(battleTeam, typeRelations, allTypes, capabilities(activePokedex).party);

  // Pokémon recommendados: análisis 100% dinámico sobre TODOS los Pokémon
  // disponibles en el Builder (allPokemonData), sin ninguna lista fija.
  // Para cada uno se simula cómo cambiaría el perfil defensivo del equipo,
  // se puntúa según las prioridades del motor de scoring, y se muestran
  // únicamente los mejores candidatos pasando todos los filtros activos.

  // Candidatos activos según la Pokedex seleccionada.
  // En modo Z: convierte pokemonZData al mismo formato AvailablePokemon.
  // En modo estándar: usa allPokemonData cargado desde PokéAPI/GraphQL.
  const activeCandidates = useMemo((): AvailablePokemon[] => {
    if (catalogRules) {
      return pokemonZData.map((p) => {
        const displayName = catalogRules.displayName(p);
        return {
          slug: displayName.toLowerCase().replace(/\s+/g, "-"),
          name: displayName,
          id: p.id ?? 0,
          dexId: p.dexId ?? p.id ?? 0,
          types: ((p.types as string[]) ?? [])
            .map((t) => normalizeTypeToApi(t))
            .filter(Boolean)
            .slice(0, 2) as [string] | [string, string],
          stats: p.stats ?? null,
          isFinalEvo: catalogRules.isFinalEvolution(p, speciesWithEvolution),
          sprite: catalogRules.spriteUrl(p),
          formLabel: p.formLabel ?? null,
          abilities: Array.isArray(p.abilities) && p.abilities.length > 0 ? p.abilities : null,
          hiddenAbility: p.hiddenAbility ?? null,
          // Learnset completo (nivel + MT + tutor + huevo), como internalNames,
          // igual que el que se calcula al elegir un Pokémon para el equipo
          // (ver fetchPokemon), pero acá se precalcula para TODOS los
          // candidatos para poder filtrar recomendaciones por movimiento.
          learnableMoveNames: Array.from(new Set([
            ...(Array.isArray(p.moves) ? p.moves.map((mv) => mv?.move).filter(Boolean) : []),
            ...(Array.isArray(p.tutorMoves) ? p.tutorMoves : []),
            ...(Array.isArray(p.eggMoves) ? p.eggMoves : []),
            ...(Array.isArray(p.tmMoves) ? p.tmMoves : []),
          ])),
        };
      });
    }
    return allPokemonCore;
  }, [catalogRules, pokemonZData, allPokemonCore, speciesWithEvolution]);

  const ability = useAbilityFilter(activePokedex, Boolean(catalogRules), lang, activeCandidates, abilitiesZDescData, abilitiesStandardData, getAbilityDisplayName);
  // Solo estos dos se siguen usando directo acá (recFilterAbility se pasa a
  // useRecommendations() más abajo, y setRecFilterAbility lo usa el header
  // al cambiar de pokédex). El resto del retorno de useAbilityFilter vive
  // encapsulado dentro de RecommendationsPanel.
  const { recFilterAbility, setRecFilterAbility } = ability;

  // Lista para el modal "estilo movimientos": nombre + descripción de cada
  // habilidad de Pokémon Z. Solo tiene sentido en esa pokédex porque es la
  // única con descripciones locales precargadas.
  const abilitiesStandardBySlug = useMemo(() => {
    const map = new Map<string, { nameEs: string; nameEn: string; descriptionEs: string; descriptionEn: string }>();
    abilitiesStandardData.forEach((a) => map.set(a.slug, a));
    return map;
  }, [abilitiesStandardData]);

  // Etiqueta a mostrar para una habilidad de la dex estándar: nombre en
  // español si ya cargó el dataset (y el idioma activo es ES), si no cae al
  // nombre formateado desde el slug en inglés (ej. "Water Absorb").
  // useCallback: ambos son props de RecommendationsPanel (memoizado).
  const getStdAbilityLabel = useCallback((slug: string): string => {
    const entry = abilitiesStandardBySlug.get(slug);
    if (entry) return lang === "es" ? entry.nameEs : entry.nameEn;
    return formatForDisplay(slug);
  }, [abilitiesStandardBySlug, lang]);

  const getStdAbilityDescription = useCallback((slug: string): string => {
    const entry = abilitiesStandardBySlug.get(slug);
    if (!entry) return "";
    return (lang === "es" ? entry.descriptionEs : entry.descriptionEn) || (lang === "es" ? entry.descriptionEn : entry.descriptionEs) || "";
  }, [abilitiesStandardBySlug, lang]);

  // ─── Motor de recomendaciones (panel "Pokémon recomendados") ───────────
  const source = useRecommendationBox(activePokedex, team, activeCandidates);
  const rec = useRecommendations(
    battleTeam,
    analysis,
    typeRelations,
    activeCandidates,
    lang,
    catalogRules,
    abilitiesStandardData,
    recFilterAbility, source, effects
  );
  // pokemonRecommendations: lo lee otro useMemo (candidatos prioritarios).
  // setRecFilterMoves: lo usa el header al cambiar de pokédex.
  // setRecFilterSortStat/setRecFilterMinStats: los usa toggleRecFilterSortStat.
  // setRecDiscarded: lo usa addCandidateToTeam (deja de recomendar lo ya agregado).
  // El resto del retorno de useRecommendations vive encapsulado dentro de
  // RecommendationsPanel.
  const { pokemonRecommendations, setRecFilterMoves, setRecFilterSortStat, setRecFilterMinStats, setRecDiscarded } = rec;

  // ─── Lo que depende de fetchPokemon y de useRecommendations ─────────────
  // Estos tres estaban declarados mucho más arriba, antes que las cosas que
  // usan. Aquí abajo el orden es el real y no hay referencias hacia adelante.

  // useCallback: es prop de RecommendationsPanel, que está memoizado.
  // Solo usa setters de estado (estables), así que no necesita dependencias.
  const toggleRecFilterSortStat = useCallback((key: keyof BaseStats) => {
    setRecFilterSortStat((prev) => {
      const next = prev === key ? null : key;
      if (next) {
        setRecFilterMinStats((prevMin) => ({ ...prevMin, [key]: "" }));
      }
      return next;
    });
  }, [setRecFilterSortStat, setRecFilterMinStats]);

  // Agrega un candidato de "Pokémon recomendados" directo al primer slot
  // vacío del equipo (si hay lugar). Reutiliza el mismo pipeline de fetch
  // que usa el buscador normal (selectPokemonSuggestion → fetchPokemon),
  // así el sprite/stats/tipos quedan idénticos a como si lo hubieras
  // buscado a mano.
  // useCallback: prop de RecommendationsPanel (memoizado).
  const addCandidateToTeam = useCallback((candidate: AvailablePokemon) => {
    const emptyIdx = team.findIndex((s) => s.name.trim() === "");
    if (emptyIdx === -1) {
      showToast(
        lang === "es"
          ? "Tu equipo ya está completo (6/6). Elimina alguno primero."
          : "Your team is already full (6/6). Remove one first."
      );
      return;
    }
    const encodedName =
      catalog && pokemonZData.length > 0
        ? `${candidate.name}#z:${candidate.id}`
        : candidate.slug;
    selectPokemonSuggestion(emptyIdx, encodedName);
    // Ya no tiene sentido seguir recomendándolo una vez que está en el equipo
    setRecDiscarded((prev) => new Set([...prev, candidate.slug]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [team, lang, activePokedex, pokemonZData, showToast, setRecDiscarded]);

  const {
    zSpritesCache, zSpriteNaturalSizes, zSpritesTrimmed,
    setZSpriteNaturalSizes, setZSpritesTrimmed,
  } = useRecommendationSprites(activePokedex, Boolean(catalogRules && pokemonZData.length), pokemonRecommendations);

  // ─── Lectura de alto nivel del equipo ───────────────────────────────────
  // Balance de stats, reparto de roles, dashboard, desglose por tipo, resumen
  // y nota global. Eran ~385 líneas aquí mismo; ahora en hooks/useTeamSummary.
  // Parte de lo que ya calculó useTeamAnalysis, por eso recibe analysis y coverage.
  const { statsAnalysis, rolesSummary, dashboard, typeDetail, teamSummary, teamScore } =
    useTeamSummary(team, typeRelations, allTypes, lang, analysis, coverage);

  // ── Valores de contexto ────────────────────────────────────────────────
  // El chrome solo se invalida al cambiar idioma, pokédex, modo de vista o
  // la lista de tipos; el estado de búsqueda cambia en cada tecla. Están
  // separados justamente para que lo segundo no arrastre a lo primero.
  const chromeValue = useMemo(
    () => ({
      lang, t, tn, badgeClass, isAdvanced, activePokedex,
      statLabels: STAT_LABELS, statOrder: STAT_ORDER, statNamesI18n: STAT_NAMES_I18N,
      allTypes, getStatColor,
    }),
    [lang, t, tn, isAdvanced, activePokedex, allTypes]
  );

  return (
    <GameContext.Provider value={activePokedex}>
    <BuilderChromeProvider value={chromeValue}>
    <SlotSearchProvider value={slotSearchValue}>
    {/* `pantalla-segura` (globals.css) pone los laterales y el inferior
        teniendo en cuenta la muesca y la barra de gestos del móvil; el
        superior se queda en Tailwind porque no depende de ellas. */}
    <div ref={rootRef} className="min-h-screen pantalla-segura pt-2 lg:pt-6 bg-linear-to-b from-slate-900 via-[#041229] to-[#031022] text-slate-100">
      {/* Notificación flotante estilo la página (reemplaza los alert() del navegador) */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-[9999] max-w-xs rounded-lg border border-amber-500/40 bg-slate-900/95 backdrop-blur px-4 py-3 shadow-xl shadow-black/40 animate-[fadeInUp_0.2s_ease-out]">
          <div className="flex items-start gap-2.5">
            <span className="text-base leading-none">⚠️</span>
            <span className="text-sm text-slate-200 leading-snug">{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-auto shrink-0 text-slate-500 hover:text-slate-300 text-xs leading-none"
            >✕</button>
          </div>
        </div>
      )}
      {/* El CSS que vivía acá (keyframes, switch de Fakemon, checkbox custom,
          scrollbars y el breakpoint xs) está en app/globals.css. Metido en el
          JSX se reinsertaba en el árbol en cada render de este componente y,
          al ser un <style> de una página, no lo veía la Guía. */}
      <BuilderHeader
        lang={lang}
        onLangChange={setLang}
        t={t}
        activePokedex={activePokedex}
        onSwitchPokedex={(id) => {
          cancelPending();
          setActivePokedex(id);
          setPokedexDropdownOpen(false);
          setRecFilterMoves([]);
          setRecFilterAbility("");
        }}
        pokedexDropdownOpen={pokedexDropdownOpen}
        onTogglePokedexDropdown={() => setPokedexDropdownOpen((v) => !v)}
        pokedexDropdownRef={pokedexDropdownRef}
        pokedexCounts={{ [activePokedex]: { pokemon: pokemonZData.length, moves: movesZData.length } }}
        isAdvanced={isAdvanced}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onOpenItemsModal={openItemsModal}
        team={team}
        teamScore={teamScore}
        getStatColor={getStatColor}
      />
      {catalog && (catalogData.failed || catalogData.loading) && (
        <div role="status" className="my-3 rounded-xl border border-amber-500/40 bg-slate-950 p-3 text-sm text-amber-200">
          {catalogData.loading ? (lang === "es" ? `Cargando datos de ${activeGame.label}…` : `Loading ${activeGame.label} data…`) :
            (lang === "es" ? `No se pudieron cargar todos los datos de ${activeGame.label}.` : `Some ${activeGame.label} data could not be loaded.`)}
          {!catalogData.loading && <button type="button" onClick={catalogData.retry} className="ml-3 underline">{lang === "es" ? "Reintentar" : "Retry"}</button>}
        </div>
      )}
      {isMounted && (
      <div className="flex flex-col gap-4">
      <div className={`grid grid-cols-1 gap-3 items-start ${team.some(s=>s.name) ? "min-[1360px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" : ""}`}>
        <TeamGrid
          team={team}
          updateSlot={updateSlot}
          setSlotManualRole={setSlotManualRole}
          moveEsMap={moveEsMap}
          moveEsDisplay={moveEsDisplay}
          getMoveLearnBadge={getMoveLearnBadge}
          activeMoves={activeMoves}
          moveFilter={moveFilter}
          teamCardRefs={teamCardRefs}
          dragFromIdx={dragFromIdx}
          dragOverIdx={dragOverIdx}
          startSlotDrag={startSlotDrag}
          captureSlotRects={captureSlotRects}
          dragMoveFrom={dragMoveFrom}
          moveDragOverIdx={moveDragOverIdx}
          handleMoveDragStart={handleMoveDragStart}
          handleMoveDragEnd={handleMoveDragEnd}
          handleMoveDragOver={handleMoveDragOver}
          handleMoveDrop={handleMoveDrop}
          abilitiesZDescData={abilitiesZDescData}
          getAbilityDisplayName={getAbilityDisplayName}
          fakemonModeOn={fakemonModeOn}
          setFakemonModeOn={setFakemonModeOn}
          openFakemonConfig={openFakemonConfig}
          savedTeams={savedTeams}
          setShowPlantillas={setShowPlantillas}
          setTeam={setTeam}
        />

        {team.some(s=>s.name) && <TeamAnalysisPanel
          lang={lang}
          t={t}
          tn={tn}
          badgeClass={badgeClass}
          isAdvanced={isAdvanced}
          loadingRelations={loadingRelations}
          analysis={analysis}
          typeRelations={typeRelations}
          typeDetail={typeDetail}
          sharedWeaknesses={sharedWeaknesses}
          typeAddSuggestions={typeAddSuggestions}
          coverage={coverage}
          attackSuggestions={attackSuggestions}
          weakCoverageSuggestion={weakCoverageSuggestion}
          moveTypeRedundancy={moveTypeRedundancy}
          statsAnalysis={statsAnalysis}
          rolesSummary={rolesSummary}
          getStatColor={getStatColor}
        />}
      </div>
      {/* ── DASHBOARD + POKÉMON IDEAL (fila 1) — solo modo avanzado ──── */}
      {isAdvanced && (
        <AdvancedDashboardRow
          lang={lang}
          t={t}
          dashboard={dashboard}
          teamSummary={teamSummary}
          coverageSupCount={coverage.supCount}
          totalTypes={Object.keys(typeRelations).length}
          tn={tn}
          badgeClass={badgeClass}
        />
      )}
      {/* ── ¿QUIÉN CONVIENE REEMPLAZAR? ─────────────────────────────── */}
      <WhoToReplacePanel
        lang={lang}
        isAdvanced={isAdvanced}
        t={t}
        teamContribution={teamContribution}
        onRemoveSlot={(idx) => updateSlot(idx, { name: "" })}
        tn={tn}
        badgeClass={badgeClass}
      />
      {/* ── POKÉMON RECOMENDADOS (fila 2 — ancho completo) ───────────── */}
      <RecommendationsPanel
        rec={rec}
        ability={ability}
        lang={lang}
        t={t}
        tn={tn}
        badgeClass={badgeClass}
        isAdvanced={isAdvanced}
        activePokedex={activePokedex}
        team={team}
        typeRelations={typeRelations}
        statLabels={STAT_LABELS}
        allTypes={allTypes}
        statNamesI18n={STAT_NAMES_I18N}
        statOrder={STAT_ORDER}
        toggleRecFilterSortStat={toggleRecFilterSortStat}
        activeMoves={activeMoves}
        getStatColor={getStatColor}
        getAbilityDisplayName={getAbilityDisplayName}
        getStdAbilityLabel={getStdAbilityLabel}
        getStdAbilityDescription={getStdAbilityDescription}
        abilitiesZDescData={abilitiesZDescData}
        zSpritesCache={zSpritesCache}
        zSpriteNaturalSizes={zSpriteNaturalSizes}
        zSpritesTrimmed={zSpritesTrimmed}
        setZSpriteNaturalSizes={setZSpriteNaturalSizes}
        setZSpritesTrimmed={setZSpritesTrimmed}
        addCandidateToTeam={addCandidateToTeam}
        loadingAllPokemonData={loadingAllPokemonData}
      />
      </div>
      )}

      {showPlantillas && (
      <SavedTeamsModal
        conPartida={capabilities(activePokedex).party}
        show={showPlantillas}
        onClose={() => { setShowPlantillas(false); setSavingNew(false); setPlantillaDraftName(""); }}
        lang={lang}
        team={team}
        onImportTeam={(imported) => {
          setTeam(imported);
          clearDrafts();
        }}
        savedTeams={savedTeams}
        maxPlantillas={MAX_PLANTILLAS}
        savingNew={savingNew}
        onStartSavingNew={() => setSavingNew(true)}
        onCancelSavingNew={() => { setSavingNew(false); setPlantillaDraftName(""); }}
        plantillaDraftName={plantillaDraftName}
        onDraftNameChange={setPlantillaDraftName}
        onSaveCurrentTeam={saveCurrentTeam}
        onLoadTeam={loadSavedTeam}
        onOverwriteTeam={overwriteSavedTeam}
        onDeleteTeam={deleteSavedTeam}
        t={t}
        tn={tn}
        badgeClass={badgeClass}
      />
      )}
      {configSlotIndex !== null && (
        <FakemonConfigModal
          editor={spriteEditor}
          t={t}
          tn={tn}
          badgeClass={badgeClass}
          allTypes={allTypes}
        />
      )}
      {/* ── Tarjeta fantasma de drag & drop (sigue al cursor/dedo) ── */}
      <DragGhostPortal
        dragFromIdx={dragFromIdx}
        dragPointerPos={dragPointerPos}
        dragGhostEl={dragGhostEl}
        dragGhostSize={dragGhostSize}
        dragGrabOffset={dragGrabOffset}
        team={team}
      />
      {/* ── Sprite Editor Modal ── */}
      {spriteEditorOpen && spriteEditorSrc && (
        <SpriteEditorModal
          src={spriteEditorSrc}
          initialTransform={editorTransform}
          lang={lang}
          onSave={handleSpriteEditorSave}
          onCancel={handleSpriteEditorCancel}
        />
      )}
      {/* ── Modal de búsqueda de objetos (botón "Objetos" del header). ── */}
      {itemsModalOpen && (
        <ItemsBrowserModal
          items={itemsData}
          combatUseful={itemsCombatUseful}
          isStandardDex={activeGame.source === "pokeapi"}
          lang={lang}
          search={itemsSearch}
          onSearchChange={setItemsSearch}
          onlyZOriginals={itemsOnlyZ}
          onToggleOnlyZOriginals={toggleItemsOnlyZ}
          onlyCombat={itemsOnlyCombat}
          onToggleOnlyCombat={toggleItemsOnlyCombat}
          hideBerries={itemsHideBerries}
          onToggleHideBerries={toggleItemsHideBerries}
          onClose={closeItemsModal}
        />
      )}
      {/* ── Footer ── */}
      <footer className="mt-10 rounded-2xl border border-slate-700/50 bg-gradient-to-br from-slate-900 via-[#050f1f] to-[#03091a] px-4 py-5 text-center shadow-xl shadow-black/40">
        <p className="text-xs text-slate-400 leading-relaxed">
          {lang === "es" ? (
            <>
              Sprites de Pokémon Z gracias a{" "}
              <a
                href="https://www.fakedex.es"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-sky-400 hover:text-sky-300 underline underline-offset-2 transition"
              >
                Fakedex
              </a>
              , por facilitar su carga y uso.
            </>
          ) : (
            <>
              Pokémon Z sprites courtesy of{" "}
              <a
                href="https://www.fakedex.es"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-sky-400 hover:text-sky-300 underline underline-offset-2 transition"
              >
                Fakedex
              </a>
              , for making them easy to load and use.
            </>
          )}
        </p>
      </footer>
    </div>
    </SlotSearchProvider>
    </BuilderChromeProvider>
    </GameContext.Provider>
  );
}
