// components/guia/NextImportantBattle.tsx
//
// Banner fijo arriba del detalle de zona: busca, a partir de la zona
// ACTIVA hacia adelante (por índice, sin dar la vuelta), la primera
// zona que tenga un entrenador con tipo === "importante", y muestra
// ese entrenador con su equipo completo. Es puramente informativo — no
// depende de progreso de visitadas, solo de dónde estás parado en la
// lista/mapa ahora mismo.
//
// Si no hay ninguna batalla importante más adelante (por ejemplo,
// estás en las últimas zonas), no se renderiza nada.

import { battleMember } from "@/components/shared/combate/gameEffects";
import { useGuideGame } from "@/games/context";
import { useGuidePreference } from "@/games/useGuidePreference";
import { esDoble } from "./dobles";
import { Simulador } from "./Simulador";
import { useId, useState } from "react";
import { Lightbulb, Users, Backpack, Crosshair, ChartNoAxesCombined, Swords, ChevronRight, ChevronLeft, CornerDownRight, MapPin, ChevronDown, ChevronUp, ArrowUpNarrowWide, Repeat } from "lucide-react";
import type { Zone } from "./types";
import { useSpeciesData } from "./useSpeciesData";
import { hitosGuia, tramoDeZona, etiquetaMax } from "./levelCaps";
import { PanelRival, ClavesRival } from "./PanelRival";
import { PanelEquipo } from "./EquipoContraRival";
import { PanelBanquillo } from "./PanelBanquillo";
import { PanelCapturas } from "./PanelCapturas";
import { analyzeRivalTeam } from "./battlePrep";
import { codecBooleano } from "@/components/shared/preferenciaLocal";
import { AVISO_INVERSO, DETALLE_INVERSO } from "./reglasCombate";
import { StarterPicker } from "./starterPicker";
import { equipoSegunInicial, tieneRanuraCondicional, useStarterChoice } from "./useStarterChoice";
import { nombreZona } from "./formato";
import styles from "./nextImportantBattle.module.css";
import { useMobile } from "../shared/useMobile";

const LS_KEY_COLAPSO = "guia:batallaColapsada";

/**
 * Empieza a buscar en la zona ACTIVA, no en la siguiente: si estás parado en un
 * bastión, la batalla que tienes por delante es la del líder que hay ahí mismo,
 * no la de la zona de después. Solo cuando la zona actual no tiene ninguna se
 * mira hacia adelante.
 */
export function findNextImportantBattle(zones: Zone[], activeIndex: number) {
  for (let i = Math.max(activeIndex, 0); i < zones.length; i++) {
    // Una zona puede tener varias: los seis del Alto Mando I, los siete de El
    // Arma Definitiva, los dos combates seguidos contra Mirra, los trece de la
    // Misión del Campanero. Se devuelven todos para poder ir pasando de uno a
    // otro; `trainer` es el primero, que es el que se pelea antes.
    const importantes = zones[i].entrenadores.filter((t) => t.tipo === "importante");
    if (importantes.length) {
      return { zoneIndex: i, zone: zones[i], trainer: importantes[0], importantes };
    }
  }
  return null;
}

const iconos = {rival:Swords, claves:Lightbulb, equipo:Users, banco:Backpack, atrapar:Crosshair, simular:ChartNoAxesCombined};
const secciones = [
  ["rival", "Rival"], ["claves", "Claves"], ["equipo", "Tu equipo"],
  ["banco", "Banquillo"], ["atrapar", "Qué atrapar"], ["simular", "Simulador"],
] as const;
type Seccion = typeof secciones[number][0];

export function NextImportantBattle({
  zones,
  activeIndex, nivelF3, cambiarNivel, partida,
  getSpriteUrl,
  onNavigate,
}: {
  zones: Zone[];
  activeIndex: number;
  nivelF3: "0" | "1" | "2";
  cambiarNivel: (nivel: "0" | "1" | "2") => void;
  partida: import("./usePartidaGuia").Partida;
  getSpriteUrl?: (speciesName: string, spriteBase?: string) => string | null;
  onNavigate: (zoneIndex: number) => void;
}) {
  const encontrado = findNextImportantBattle(zones, activeIndex);
  const { guide } = useGuideGame();
  const [colapsado, setColapsado] = useGuidePreference(LS_KEY_COLAPSO, false, codecBooleano);
  const mobile = useMobile();
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const { inicial } = useStarterChoice();

  // Cuál de las batallas importantes de la zona se está mostrando. Vuelve a la
  // primera en cuanto cambia la zona de destino: si no, al pasar de una zona
  // con siete combates a una con dos quedaría apuntando a un índice que ya no
  // existe, y además lo natural es empezar por el primero que se pelea.
  //
  // La selección se guarda junto a la zona a la que pertenece, así el reinicio
  // sale de comparar en el render y no de un efecto que corrige después.
  const [seleccion, setSeleccion] = useState<{ zona: number | null; indice: number }>({
    zona: null,
    indice: 0,
  });
  const zonaDestino = encontrado?.zoneIndex ?? null;
  const elegido = seleccion.zona === zonaDestino ? seleccion.indice : 0;
  const elegir = (siguiente: (n: number) => number) =>
    setSeleccion({ zona: zonaDestino, indice: siguiente(elegido) });

  const id = useId();
  const [pestana, seleccionar] = useState<{ combate: string; seccion: Seccion } | null>(null);

  const importantes = encontrado?.importantes ?? [];
  const indiceActual = Math.min(elegido, Math.max(importantes.length - 1, 0));
  const next = encontrado ? { ...encontrado, trainer: importantes[indiceActual] } : null;

  const alternarColapso = () => setColapsado((previo) => !previo);

  const { getSpeciesInfo } = useSpeciesData();
  if (!next) return null;

  const { zoneIndex, zone, trainer } = next;
  const enEstaZona = zoneIndex === activeIndex;
  const esBoss = Boolean(trainer.esBoss);
  const tramo = tramoDeZona(zones, zoneIndex, hitosGuia(guide));
  const battle = guide.effects ? { ...trainer, equipo: trainer.equipo.map(m => battleMember(m, guide.effects)) } : trainer;
  const rivalAnalysis = analyzeRivalTeam(battle, getSpeciesInfo, inicial);
  const faltanZonas = zoneIndex - activeIndex;
  const hayVarias = importantes.length > 1;
  const rivales = equipoSegunInicial(battle.equipo, inicial);
  const apoyo=esDoble(trainer) && /aliad[oa]/i.test(trainer.notas ?? "")
    ? zone.entrenadores.find(t=>t.tipo==="aliado" || /aliad[oa]$/i.test(t.nombre)) : undefined;
  const siguienteBatalla = importantes[indiceActual + 1];

  // En móvil empieza resumido y se abre por batalla. En escritorio se conserva
  // la preferencia anterior y el combate de esta zona se muestra completo.
  const battleKey = `${zone.id}:${indiceActual}`;
  const plegado = mobile ? mobileExpanded !== battleKey : colapsado && !enEstaZona;

  const pestanaActiva = pestana?.combate === battleKey ? pestana.seccion : "rival";

  return (
    <div
      className={`${styles.battle} relative mb-5 overflow-hidden rounded-2xl border border-red-500/30 bg-gradient-to-br from-red-950/40 via-slate-950/60 to-slate-950/60 transition-[padding] duration-200 ease-out motion-reduce:transition-none ${
        plegado ? "px-3 py-2.5" : "p-2.5 sm:p-3"
      }`}
    >
      <span className="pointer-events-none absolute left-2.5 top-2.5 h-2.5 w-2.5 border-l border-t border-red-500/40" />
      <span className="pointer-events-none absolute right-2.5 top-2.5 h-2.5 w-2.5 border-r border-t border-red-500/40" />

      <div
        className={`flex flex-wrap items-center justify-between gap-2 transition-[margin] duration-200 ease-out motion-reduce:transition-none ${
          plegado ? "" : "mb-3"
        }`}
      >
        <div className="flex min-w-0 flex-auto flex-wrap items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-500/15 ring-1 ring-red-500/30">
            <Swords className="h-3.5 w-3.5 text-red-400" />
          </span>
          <div className="min-w-0 flex-1 basis-24">
            <div className="text-xs font-medium text-rose-300">
              {enEstaZona ? "Batalla importante de esta zona" : "Próxima batalla importante"}
              {/* El "1 de 2" ya no va aquí: vive entre las flechas, que es
                  donde se mira cuando se está cambiando de combate. */}
            </div>
            <div className="text-[15px] font-extrabold text-slate-100">{trainer.nombre}</div>
          </div>

          {/* Con varias batallas en la misma zona el banner enseñaba solo la
              primera y las demás quedaban fuera de la preparación (el análisis
              de debilidades, los candidatos a capturar). Las flechas van por la
              lista en orden de combate.
              Van como un paginador entero — flecha, posición, flecha — y no
              como dos botones sueltos: antes el "1 de 2" estaba en el texto de
              arriba, lejos, y las flechas no se leían como un control. */}
          {hayVarias && (
            <div className="ml-1 flex shrink-0 items-center gap-0.5 rounded-full border border-red-400/30 bg-red-400/10 p-0.5">
              <button
                type="button"
                onClick={() => elegir((n) => Math.max(n - 1, 0))}
                disabled={indiceActual === 0}
                title="Batalla anterior de esta zona"
                aria-label="Batalla anterior de esta zona"
                className="flex h-8 w-8 items-center justify-center rounded-full text-red-300 transition hover:bg-red-400/25 hover:text-red-100 disabled:cursor-not-allowed disabled:text-slate-700 disabled:hover:bg-transparent"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="select-none px-0.5 text-[12px] font-bold tabular-nums text-red-200/90">
                {indiceActual + 1}/{importantes.length}
              </span>
              <button
                type="button"
                onClick={() => elegir((n) => Math.min(n + 1, importantes.length - 1))}
                disabled={indiceActual === importantes.length - 1}
                title={siguienteBatalla ? `Siguiente: ${siguienteBatalla.nombre}` : "Siguiente batalla de esta zona"}
                aria-label="Siguiente batalla de esta zona"
                className="flex h-8 w-8 items-center justify-center rounded-full text-red-300 transition hover:bg-red-400/25 hover:text-red-100 disabled:cursor-not-allowed disabled:text-slate-700 disabled:hover:bg-transparent"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        {/* El nivel máximo del tramo. Va en la cabecera y no dentro de la
            ficha porque sigue a la vista con el banner plegado: es el dato que
            decide con qué te presentas al combate. */}
        {tramo && (
          <span
            title={
              tramo.hito
                ? `Tramo ${tramo.numero} de ${tramo.total} — hasta ${tramo.hito.etiqueta} (${tramo.hito.entrenador}).` +
                  (tramo.cap === null
                    ? " Aquí el máximo ya no es fijo: los rivales escalan con la media de nivel de tu equipo."
                    : ` Tu equipo no pasa del nivel ${tramo.cap} hasta ganar ese combate.`)
                : "Postgame: ya no queda nada que superar, el máximo es el nivel 100."
            }
            className="ml-auto flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-sky-400/30 bg-sky-400/10 px-2 py-1 text-[12px] font-semibold text-sky-300"
          >
            <ArrowUpNarrowWide className="h-3 w-3 shrink-0" />
            {etiquetaMax(tramo)}
          </span>
        )}

        </div>

        <div className="flex min-w-0 flex-auto items-center gap-2">
        {/* Dos situaciones distintas y conviene distinguirlas de un vistazo: o
            el combate es de la zona que estás mirando (te toca ya), o está más
            adelante y el botón sirve para ir. */}
        <button
          type="button"
          onClick={() => onNavigate(zoneIndex)}
          title={enEstaZona ? "El combate es en esta misma zona" : `Ir a ${nombreZona(zone.zona)}`}
          className={`flex min-h-11 min-w-0 flex-1 flex-wrap items-center justify-center gap-1 rounded-xl border px-2 py-1 text-xs font-semibold transition ${
            enEstaZona
              ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20"
              : "border-red-400/30 bg-red-400/10 text-red-300 hover:bg-red-400/20"
          }`}
        >
          <span
            className={`flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium ${
              enEstaZona ? "bg-emerald-400/20 text-emerald-200" : "bg-red-400/20 text-red-200"
            }`}
          >
            {enEstaZona ? (
              <>
                <MapPin className="h-2.5 w-2.5" /> Aquí
              </>
            ) : (
              <>
                <CornerDownRight className="h-2.5 w-2.5" />
                {faltanZonas === 1 ? "Siguiente" : `En ${faltanZonas} zonas`}
              </>
            )}
          </span>
          {nombreZona(zone.zona)}
          {!enEstaZona && <ChevronRight className="h-3 w-3" />}
        </button>

          {/* En móvil también se puede plegar el combate de esta zona. */}
          {(!enEstaZona || mobile) && (
            <button
              type="button"
              onClick={() => mobile ? setMobileExpanded(plegado ? battleKey : null) : alternarColapso()}
              title={plegado ? "Mostrar la ficha completa" : "Plegar la ficha"}
              aria-expanded={!plegado}
              className="flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-sky-700/60 bg-sky-950/60 px-2.5 text-sm font-semibold text-sky-200 transition hover:border-slate-500 hover:text-slate-200"
            >
              {plegado ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
              {plegado ? "Ver" : "Plegar"}
            </button>
          )}
        </div>
      </div>

      {/* Plegado sin animación: se monta o no se monta. Hubo una versión
          animada con motion (altura de 0 a "auto") y se quitó a propósito.
          Si se quiere recuperar, el problema a resolver es que `height: auto`
          no se puede interpolar en CSS, y que `grid-template-rows` de 0fr a
          1fr se queda clavado en 0 con la transición activa. */}
      {!plegado && (
        <div>

      {guide.profile === "z" && trainer.nombre === "Regente F3" && (
        <label className="mb-4 block rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm text-sky-200">
          Dificultad de F3 · Modo normal
          <select aria-label="Interruptores de F3" value={nivelF3}
            className="my-2 block w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-base text-slate-100"
            onChange={e => cambiarNivel(e.target.value as typeof nivelF3)}>
            <option value="0">0 interruptores · Base</option>
            <option value="1">1 interruptor · Difícil</option>
            <option value="2">2 interruptores · Máxima</option>
          </select>
          {nivelF3 === "0" ? "Recompensas básicas" : "Extra · Chapa Robusta y Chapa Espíritu"}
          {nivelF3 === "2" && " y Poción Brillante"}
        </label>
      )}
      {/* Solo en combates de rival: el resto de entrenadores no tienen la
          ranura que depende del inicial. */}
      {guide.profile === "z" && tieneRanuraCondicional(trainer.equipo) && <StarterPicker getSpriteUrl={getSpriteUrl} />}

      {/* Un combate con la tabla del revés cambia TODO lo que hay debajo, así
          que va antes y en su propio bloque: si esto se lee después de las
          debilidades, ya has entendido el combate al revés. */}
      {rivalAnalysis?.inverso && (
        <div
          title={DETALLE_INVERSO}
          className="mt-3 flex items-start gap-2 rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/10 px-3 py-2.5 text-xs leading-snug text-fuchsia-200"
        >
          <Repeat className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-300" />
          <span>
            <span className="font-bold uppercase tracking-wide">{AVISO_INVERSO}.</span>{" "}
            <span className="text-fuchsia-200/80">{DETALLE_INVERSO}</span>
          </span>
        </div>
      )}

      <div role="tablist" aria-label="Combate importante"
        className={`${styles.tabs} my-3 gap-1 rounded-xl border border-slate-700/70 bg-slate-950/70 p-1`}>
        {secciones.map(([clave, titulo], indice) => (
          <button key={clave} type="button" role="tab" id={id + clave}
            aria-selected={clave === pestanaActiva} aria-controls={id + "-panel-" + clave}
            tabIndex={clave === pestanaActiva ? 0 : -1}
            className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-xs leading-tight font-semibold text-slate-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-sky-300 aria-selected:bg-sky-900 aria-selected:text-white aria-selected:ring-1 aria-selected:ring-inset aria-selected:ring-sky-400/60"
            onClick={() => seleccionar({ combate: battleKey, seccion: clave })}
            onKeyDown={e => {
              const total = secciones.length;
              const destino = { ArrowLeft: (indice + total - 1) % total, ArrowRight: (indice + 1) % total,
                Home: 0, End: total - 1 }[e.key];
              if (destino === undefined) return;
              e.preventDefault();
              const seccion = secciones[destino][0];
              seleccionar({ combate: battleKey, seccion });
              document.getElementById(id + seccion)?.focus();
            }}>
            {(() => { const Icon = iconos[clave]; return <Icon aria-hidden="true" className="size-4"/>; })()}
            {titulo}
          </button>
        ))}
      </div>

      {secciones.map(([clave]) => clave !== pestanaActiva &&
        <div key={clave} role="tabpanel" hidden id={id + "-panel-" + clave} aria-labelledby={id + clave} />)}
      <div role="tabpanel" tabIndex={0} id={id + "-panel-" + pestanaActiva} aria-labelledby={id + pestanaActiva}>
      {pestanaActiva === "simular" && (
        <div key={battleKey + nivelF3 + inicial}>
          <Simulador key={battleKey} dobleInicial={esDoble(trainer)} nombreApoyo={apoyo?.nombre}
            apoyo={apoyo ? equipoSegunInicial(apoyo.equipo,inicial) : []} partida={partida} rivales={rivales} inverso={!!rivalAnalysis?.inverso}/>
        </div>
      )}
      {pestanaActiva === "rival" && (
        <PanelRival trainer={trainer} zona={zone.zona} rivales={equipoSegunInicial(trainer.equipo, inicial)} getSpriteUrl={getSpriteUrl} />
      )}
      {pestanaActiva === "claves" && <ClavesRival getSpriteUrl={getSpriteUrl} trainer={trainer} rivalAnalysis={rivalAnalysis} />}
      {pestanaActiva === "banco" && (
        <PanelBanquillo zones={zones} partida={partida} rivales={rivales}
          rivalAnalysis={rivalAnalysis} getSpriteUrl={getSpriteUrl} />
      )}
      {pestanaActiva === "equipo" && (
        <PanelEquipo rivales={rivales} rivalAnalysis={rivalAnalysis} esBoss={esBoss} />
      )}
      {pestanaActiva === "atrapar" && (
        <PanelCapturas zones={zones} activeIndex={activeIndex} zoneIndex={zoneIndex}
          rivalAnalysis={rivalAnalysis} tramo={tramo} esBoss={esBoss}
          nombreRival={trainer.nombre} getSpriteUrl={getSpriteUrl} />
      )}
      </div>
        </div>
      )}
    </div>
  );
}
