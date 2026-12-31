import { plainZone } from "./progressIdentity";
import { useGuideGame } from "@/games/context";
import { useGuidePreference } from "@/games/useGuidePreference";
import { useEffect, useMemo, useRef, useState } from "react";
import { codecTexto } from "@/components/shared/preferenciaLocal";
import { activeZoneCodec } from "./progressIdentity";
import { fusionarLugar, lugarQueContiene, resolverLugares } from "./lugares";
import { visitasDeGuia } from "./visitas";
import { normalizarBusqueda } from "./useGlobalSearchIndex";
import { sinNadaQueMostrar, zoneMatchesFilter, type CollectionFilterKey, type PorMarcar } from "./filtrosZona";
import type { Partida } from "./usePartidaGuia";
import { idMt, type usePendientes } from "./usePendientes";
import type { useGuideCollections } from "./useGuideCollections";

const LS_KEY_ZONE = "guia:lastZoneIndex";
const LS_KEY_VIEW = "guia:lastView";
const LS_KEY_MODO = "guia:lastModo";

// Dos formas de recorrer los mismos datos. "historia" es el orden de la guía,
// con sus vueltas y sus segundas visitas; "zonas" enseña las partes contiguas de cada
// visita juntas. Ver components/guia/lugares.ts.
export type Modo = "historia" | "zonas";

const codecVista = codecTexto(["lista", "mapa"] as const);
const codecModo = codecTexto(["historia", "zonas"] as const);

export function useNavegacionGuia(
  partida: Partida,
  collection: ReturnType<typeof useGuideCollections>["collection"],
  pendientes: ReturnType<typeof usePendientes>,
) {
  const {id, guide} = useGuideGame();
  const legacy = id === "pokemon-z";
  const { zones, localidades, nuzlocke } = partida;
  const { isVisited, toggleVisited } = partida.visitas;
  const [search, setSearch] = useState("");
  const [activeZoneId, setActiveZoneId] = useGuidePreference(`${LS_KEY_ZONE}:v2`, null, legacy ? activeZoneCodec : plainZone, LS_KEY_ZONE);
  const activeZoneIndex = zones.findIndex((zone) => zone.id === activeZoneId);
  const setActiveZoneIndex = (index: number) => setActiveZoneId(zones[index]?.id ?? null);
  const [savedView, setView] = useGuidePreference(LS_KEY_VIEW, "lista", codecVista);
  const view = guide.map ? savedView : "lista";
  const [modo, setModo] = useGuidePreference(LS_KEY_MODO, "historia", codecModo);
  const [activeFilters, setActiveFilters] = useState<Set<CollectionFilterKey>>(new Set());
  const [soloVisitadasIncompletas, setSoloVisitadasIncompletas] = useState(false);
  const lugares = useMemo(() => visitasDeGuia(resolverLugares(zones), zones), [zones]);
  const pendientesGuardados = new Set(pendientes.entries.map((entry) => entry.zonaId));
  const capturasPendientes = new Set(
    nuzlocke.activo
      ? localidades.filter(({ clave }) => !nuzlocke.estados.has(clave)).flatMap(({ entradas }) => entradas)
      : [],
  );
  const porMarcar = zones.map((zona, index): PorMarcar[] => {
    const guardado=pendientesGuardados.has(zona.id) ||
      zona.mts.some(mt=>pendientes.isPending(idMt(mt.numero+" · "+mt.movimiento)));
    const tipos: PorMarcar[] = guardado ? ["guardados"] : [];
    if (zona.arco || zona.separador || !isVisited(zona.id)) return tipos;
    const pagina = zona.pagina_alquimia;
    if (pagina?.presente && [pagina.descripcion, ...(pagina.adicionales ?? [])].some((_, i) => !collection.isPaginaChecked(index, i))) tipos.push("paginas");
    if (zona.mts.some((_, i) => !collection.isMtChecked(index, i))) tipos.push("mts");
    if (zona.nido_alfa && !collection.isNidoChecked(index)) tipos.push("nidos");
    if (zona.habitante_acrilico && !collection.isHabitanteChecked(index)) tipos.push("habitantes");
    if (capturasPendientes.has(index) && zona.pokemon_salvajes.length > 0) tipos.push("captura");
    return tipos;
  });
  const coincidePendiente = (index: number) => isVisited(zones[index].id) && porMarcar[index].some((tipo) =>
    activeFilters.size === 0 || (tipo !== "guardados" && tipo !== "captura" && activeFilters.has(tipo))
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  function toggleFilter(key: CollectionFilterKey) {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  // Lista filtrada, conservando el índice original de cada zona (clave
  // real de identidad) junto al objeto.
  const filteredZones = (() => {
    const f = normalizarBusqueda(search);
    let withIndex = zones.map((z, index) => ({ z, index })).filter(({ z }) => !sinNadaQueMostrar(z));
    if (f) withIndex = withIndex.filter(({ z }) => normalizarBusqueda(z.zona).includes(f));
    if (soloVisitadasIncompletas) return withIndex.filter(({ index }) => coincidePendiente(index));
    if (activeFilters.size > 0) {
      withIndex = withIndex.filter(({ z }) => {
        for (const key of activeFilters) {
          if (zoneMatchesFilter(z, key)) return true;
        }
        return false;
      });
    }
    return withIndex;
  })();

  // Los arcos narrativos no son sitios que visitar, y las entradas vacías ni
  // siquiera se listan, así que ninguno cuenta para el porcentaje de
  // exploración.
  const zonasReales = zones.filter((z) => !z.arco && !z.separador && !sinNadaQueMostrar(z)).length;

  const activeIndex = activeZoneIndex !== null && zones[activeZoneIndex] ? activeZoneIndex : zones.length > 0 ? 0 : -1;
  const activeZone = activeIndex >= 0 ? zones[activeIndex] : null;

  const lugaresFiltrados = (() => {
    const f = normalizarBusqueda(search);
    return lugares.filter((l) => {
      // Se busca por el nombre del lugar Y por el de sus entradas: quien
      // escribe "parte 2" está buscando la Ruta 8 igual.
      if (
        f &&
        !normalizarBusqueda(l.nombre).includes(f) &&
        !l.entradas.some((i) => normalizarBusqueda(zones[i].zona).includes(f))
      ) {
        return false;
      }
      if (soloVisitadasIncompletas) return l.entradas.some(coincidePendiente);
      if (activeFilters.size === 0) return true;
      return l.entradas.some((i) => {
        for (const key of activeFilters) {
          if (zoneMatchesFilter(zones[i], key)) return true;
        }
        return false;
      });
    });
  })();

  // En la vista de Zonas lo que se enseña es el LUGAR que contiene la entrada
  // activa. La navegación usa su primera visita; al persistir se convierte
  // ese índice al ID estable de la zona.
  const lugarActivo = modo === "zonas" && activeIndex >= 0 ? lugares.find(l => l.entradas.includes(activeIndex)) ?? null : null;
  const zonaMostrada = lugarActivo ? fusionarLugar(zones, lugarActivo) : activeZone;
  const indiceMostrado = lugarActivo ? lugarActivo.principal : activeIndex;
  const posicionLugar = lugarActivo ? lugares.indexOf(lugarActivo) : -1;

  // Un lugar está visitado cuando lo están todas sus visitas; marcarlo marca
  // todas de golpe, que es lo que el botón promete.
  const lugarVisitado = lugarActivo ? lugarActivo.entradas.every((i) => isVisited(zones[i].id)) : false;
  const toggleLugarVisitado = () => {
    if (!lugarActivo) return;
    const nombres = Array.from(new Set(lugarActivo.entradas.map((i) => zones[i].id)));
    for (const nombre of nombres) {
      if (isVisited(nombre) === lugarVisitado) toggleVisited(nombre);
    }
  };

  /**
   * Ir a una entrada concreta desde fuera de la lista (buscador global, mapa,
   * pills de conexiones). Si en la vista de Zonas el destino no es un sitio
   * sino un paso de guion, se cambia a Historia: es donde ese paso existe.
   */
  function irAZona(idx: number) {
    setView("lista");
    setActiveZoneIndex(idx);
    setMobileNavOpen(false);
    if (modo === "zonas" && !lugarQueContiene(zones, idx)) setModo("historia");
  }

  // La lista de zonas se recorre desde fuera: con las flechas de anterior/
  // siguiente del detalle, con los pills de conexiones, con el buscador global.
  // Sin esto la lista se queda donde estaba y la zona activa acaba fuera de
  // pantalla, así que se centra sola en cuanto cambia.
  const listaRef = useRef<HTMLDivElement>(null);
  const activoRef = useRef<HTMLButtonElement>(null);
  // El primer centrado (restaurar la zona guardada al abrir) va sin animación:
  // ver la lista desplazándose sola nada más entrar parece un fallo.
  const yaCentro = useRef(false);

  useEffect(() => {
    const lista = listaRef.current;
    const activo = activoRef.current;
    if (!lista || !activo) return;

    // Por rect y no por offsetTop: el botón no tiene por qué tener al contenedor
    // como offsetParent, y con cualquier ancestro posicionado en medio la cuenta
    // saldría desplazada.
    const rActivo = activo.getBoundingClientRect();
    const rLista = lista.getBoundingClientRect();
    const delta = rActivo.top - rLista.top - (rLista.height - rActivo.height) / 2;
    if (Math.abs(delta) < 2) return;

    lista.scrollBy({ top: delta, behavior: yaCentro.current ? "smooth" : "auto" });
    yaCentro.current = true;
  }, [indiceMostrado, view, modo, mobileNavOpen, search, activeFilters, soloVisitadasIncompletas, zones]);

  // Las conexiones genéricas apuntan a la visita más cercana en el recorrido.
  function navigateByName(zoneName: string) {
    const destino = zones.findIndex(z => z.zona === zoneName);
    const grupo = lugarQueContiene(zones, destino);
    const visitas = lugares.filter(l => grupo?.entradas.includes(l.principal)).map(l => l.principal);
    const idx = visitas[0] === destino
      ? visitas.filter(i => i !== activeIndex).sort((a,b) => Math.abs(a-activeIndex) - Math.abs(b-activeIndex) || b-a)[0] ?? destino
      : destino;
    if (idx >= 0) irAZona(idx);
  }

  return {
    zonasReales, view, setView, irAZona, modo, lugares, setModo, activeIndex,
    zonaMostrada, indiceMostrado, setActiveZoneIndex, navigateByName,
    lugarActivo, posicionLugar, lugarVisitado, toggleLugarVisitado,
    panel: {
      mobileNavOpen, setMobileNavOpen, search, setSearch, activeFilters, toggleFilter,
      soloVisitadasIncompletas, setSoloVisitadasIncompletas, lugaresFiltrados,
      filteredZones, listaRef, activoRef, porMarcar,
    },
  };
}

export type NavegacionGuia = ReturnType<typeof useNavegacionGuia>;
