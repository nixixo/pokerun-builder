import { EstadoVacio } from "../shared/EstadoVacio";
import { Info as InfoIcon, Swords, MapPin, UserRound, ShieldAlert, Crown, CornerRightDown, TrendingUp } from "lucide-react";
import type { Zone } from "./types";
import type { Tramo } from "./levelCaps";
import { useSpeciesData } from "./useSpeciesData";
import { useEvolutions } from "./useEvolutions";
import { useEquipoBuilder } from "./useEquipoBuilder";
import { findPreviousImportantBattle, buildCaptureCandidates, BST_POTENTE,
  type RivalAnalysis, type FormaAlcanzable } from "./battlePrep";
import { ZoneSpriteImg } from "./zoneSpriteImage";
import { TypeBadge, TYPE_LABEL_ES } from "./TipoCombate";
import { nombreZona } from "./formato";
import styles from "./nextImportantBattle.module.css";

/**
 * La cadena entera, escrita, para el tooltip: "Gible → Gabite (nivel 24) →
 * Garchomp (nivel 48)". En la tarjeta solo cabe la forma final y su nivel, y sin
 * esto no habría forma de ver qué hace falta en los pasos intermedios — que es
 * justo lo que importa cuando alguno pide una piedra o un intercambio.
 */
function cadenaEvolutiva(capturado: string, forma: FormaAlcanzable): string {
  const tramos = forma.pasos.map((p) => `${p.a} (${p.nivel !== null ? `nivel ${p.nivel}` : p.metodo})`);
  return `${capturado} → ${tramos.join(" → ")}`;
}

/**
 * Lo que va junto al nombre de la evolución en la tarjeta. Con el nivel basta
 * cuando la cadena se cierra subiendo de nivel; si no depende del nivel, lo
 * útil es el requisito (la piedra, el intercambio), no un "Nv." que no existe.
 */
function detalleEvolucion(forma: FormaAlcanzable): string {
  if (forma.nivel !== null) return `Nv. ${forma.nivel}`;
  return forma.pasos[forma.pasos.length - 1]?.metodo ?? "";
}

export function PanelCapturas({
  zones, activeIndex, zoneIndex, rivalAnalysis, tramo, esBoss, nombreRival, getSpriteUrl,
}: {
  zones: Zone[];
  activeIndex: number;
  zoneIndex: number;
  rivalAnalysis: RivalAnalysis;
  tramo: Tramo;
  esBoss: boolean;
  nombreRival: string;
  getSpriteUrl?: (speciesName: string, spriteBase?: string) => string | null;
}) {
  const equipo = useEquipoBuilder();
  const { getSpeciesInfo } = useSpeciesData();
  const { pasosDesde } = useEvolutions();
  const prev = findPreviousImportantBattle(zones, activeIndex);
  const fromIndexExclusive = prev?.zoneIndex ?? -1;
  const candidatePool = buildCaptureCandidates(
    zones,
    fromIndexExclusive,
    zoneIndex,
    rivalAnalysis.sharedWeaknesses,
    rivalAnalysis.aceWeaknesses,
    getSpeciesInfo,
    tramo?.capEfectivo ?? 0,
    pasosDesde,
    rivalAnalysis.attackTypes,
    equipo.miembros,
    rivalAnalysis.bstMedio,
    rivalAnalysis.inverso
  );

  return (
    <div className="mt-3 rounded-xl border border-emerald-500/20 bg-slate-950/40 p-3">
      {candidatePool.candidates.length === 0 &&
        <EstadoVacio titulo="Sin capturas recomendadas en este tramo."/>}
      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        {candidatePool.candidates.length>0 && tramo.cap !== null && (
          <span className="text-xs text-slate-400">
            Evoluciones hasta el Nv. {tramo.cap}
          </span>
        )}
      </div>
      <div className={styles.cards}>
        {candidatePool.candidates.map((c) => {
          // El protagonista de la tarjeta es la forma con la que vas a
          // pelear, no la que atrapas: los tipos y la puntuación ya son los
          // suyos, y enseñar el sprite del bebé al lado de los tipos de la
          // evolución era justo lo confuso. Lo que se captura pasa a la
          // línea de abajo, que es donde importa a la hora de ir a buscarlo.
          const nombreUsado = c.evolucion?.nombre ?? c.name;
          // `spriteBase` solo vale para lo capturado: las evoluciones salen
          // de la tabla con su nombre canónico y resuelven solas.
          const sprite = c.evolucion
            ? getSpriteUrl?.(c.evolucion.nombre) ?? null
            : getSpriteUrl?.(c.name, c.spriteBase) ?? null;
          return (
            // Tarjeta en columna y a toda la altura de su celda: los motivos
            // son de largo muy distinto (uno tiene tres líneas y otro
            // ninguna) y con la fila horizontal de antes cada sprite quedaba
            // a una altura, con la zona flotando donde le tocara. Así la
            // cabecera arranca siempre arriba y la zona se pega abajo con
            // `mt-auto`, y las cuatro tarjetas se leen en la misma retícula.
            <div
              key={c.name}
              className={`flex h-full flex-col gap-2 rounded-xl border border-l-[3px] p-2.5 ${
                c.hitsAce ? "border-amber-500/40 bg-amber-500/5" : "border-slate-700/50 bg-slate-900/70"
              }`}
            >
              {/* `items-start` y no `items-center`: los tipos de un Pokémon
                  doble envuelven a dos líneas en columna estrecha, y
                  centrando la fila el sprite bajaba siete píxeles solo en
                  esas tarjetas — la fila de sprites quedaba en zigzag. */}
              <div className="flex items-start gap-2.5">
                {/* Mismo tamaño de sprite que las fichas de salvajes y de
                    entrenador: el Pokémon es el protagonista de la tarjeta
                    y con 36 px competía con el texto en vez de mandar. */}
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-radial from-sky-800/40 to-slate-950/80 ring-1 ring-sky-300/15">
                  {c.hitsAce && (
                    <Crown className="absolute -right-1 -top-1 h-3.5 w-3.5 text-amber-400 drop-shadow" />
                  )}
                  {sprite ? (
                    <ZoneSpriteImg
                      rawUrl={sprite}
                      alt={nombreUsado}
                      className="h-12 w-12 object-contain [image-rendering:pixelated]"
                      placeholderClassName="h-6 w-6 opacity-40 animate-pulse"
                    />
                  ) : (
                    <span className="text-[11px] text-slate-600">?</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-1.5">
                    <span className="break-words text-sm font-bold text-slate-100">{nombreUsado}</span>
                    {/* Las stats justifican por sí solas media lista, así que
                        el número va a la vista y no escondido en un hover. */}
                    {c.bst >= BST_POTENTE && (
                      <span
                        title={`${c.bst} de suma de stats base. Un Pokémon así aguanta y pega más que casi cualquier cosa que se atrape en el tramo, tenga o no ventaja de tipo.`}
                        className="flex shrink-0 items-center gap-0.5 rounded-md bg-violet-500/15 px-1 py-0.5 text-[11px] font-extrabold tabular-nums text-violet-300 ring-1 ring-violet-500/30"
                      >
                        <TrendingUp className="h-2.5 w-2.5" />
                        {c.bst}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {c.types.map((t) => (
                      <TypeBadge key={t} type={t} destacado={c.offensiveHits.includes(t)} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Los porqués, todos con icono del mismo tamaño para que
                  formen un raíl a la izquierda en vez de tres líneas sueltas.
                  Toda tarjeta tiene al menos uno — o pega bien, o es potente:
                  son las dos únicas razones por las que algo entra aquí. */}
              <div className="flex flex-col gap-1 border-t border-slate-800/70 pt-1.5 text-xs leading-snug">
                  {/* La ventaja de tipo se decía solo encendiendo un poco el
                      badge del tipo, que no lo ve nadie. Dicho con números
                      es la información que justifica la recomendación. */}
                  {(c.golpeaA > 0 || c.hitsAce) && (
                    <div className="flex items-center gap-1 font-semibold text-emerald-300/90">
                      <Swords className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">
                        {/* En un combate contra un Pokémon suelto no hay
                            "as del equipo" que valga: el as es el jefe. */}
                        {c.golpeaA > 0
                          ? `pega x2 a ${c.golpeaA} del equipo${c.hitsAce ? ", incluido el as" : ""}`
                          : esBoss
                            ? `le pega x2 a ${rivalAnalysis?.ace?.name ?? nombreRival}`
                            : "pega x2 al as del equipo"}
                      </span>
                    </div>
                  )}
                  {c.porPoder && (
                    <div className="flex items-center gap-1 font-semibold text-violet-300/90">
                      <TrendingUp className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">por stats, no por tipo</span>
                    </div>
                  )}
                  {/* Lo que aporta a TU equipo, no al combate: por qué este
                      está por delante de otro que puntúa igual contra el rival. */}
                  {c.tapaHuecos.length > 0 && (
                    <div
                      title={`Tu equipo recibe x2 de ${c.tapaHuecos
                        .map((t) => TYPE_LABEL_ES[t])
                        .join(", ")} y este los aguanta.`}
                      className="flex items-center gap-1 text-sky-300/90"
                    >
                      <UserRound className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">
                        tapa {c.tapaHuecos.slice(0, 2).map((t) => TYPE_LABEL_ES[t]).join(", ")} de tu equipo
                      </span>
                    </div>
                  )}
                  {/* El reparo, si lo hay. El descuento del ranking ya lo
                      castiga; esto es para que no sorprenda en el combate. */}
                  {c.enRiesgo.length > 0 && (
                    <div className="flex items-center gap-1 text-rose-300/80">
                      <ShieldAlert className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">
                        le pegan x2: {c.enRiesgo.map((t) => TYPE_LABEL_ES[t]).join(", ")}
                      </span>
                    </div>
                  )}
                  {c.evolucion && (
                    <div
                      title={cadenaEvolutiva(c.name, c.evolucion)}
                      className="flex items-center gap-1 text-sky-300/90"
                    >
                      <CornerRightDown className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">
                        se atrapa como <span className="font-semibold">{c.name}</span> ·{" "}
                        {detalleEvolucion(c.evolucion)}
                      </span>
                      {/* El aviso solo cuando además del nivel hace falta otra
                          cosa: si el requisito ya está escrito ahí al lado, el
                          icono no añade nada. */}
                      {c.evolucion.necesitaAlgoMas && c.evolucion.nivel !== null && (
                        <InfoIcon className="h-2.5 w-2.5 shrink-0 text-slate-500" />
                      )}
                    </div>
                  )}
              </div>

              <div
                title={c.zoneNames.map(nombreZona).join(", ")}
                className="mt-auto flex items-center gap-1 rounded-md bg-sky-950/60 px-2 py-1 text-xs text-sky-200"
              >
                <MapPin className="size-3 shrink-0" />
                <span className="break-words">{c.zoneNames.map(nombreZona).join(", ")}</span>
              </div>
            </div>
          );
        })}
      </div>
      {candidatePool.unmatchedNames.length > 0 && (
        <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
          <InfoIcon className="h-2.5 w-2.5 shrink-0" />
          Sin datos de {candidatePool.unmatchedNames.join(", ")}.
        </p>
      )}
    </div>
  );
}
