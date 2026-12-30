import { EstadoVacio } from "../shared/EstadoVacio";
import { Info as InfoIcon, Swords, MapPin, UserRound, ShieldAlert, CornerRightDown, TrendingUp } from "lucide-react";
import type { Zone } from "./types";
import type { Tramo } from "./levelCaps";
import { useSpeciesData } from "./useSpeciesData";
import { useEvolutions } from "./useEvolutions";
import { useEquipoBuilder } from "./useEquipoBuilder";
import { findPreviousImportantBattle, buildCaptureCandidates, BST_POTENTE,
  type RivalAnalysis, type FormaAlcanzable } from "./battlePrep";
import { TarjetaAnalisis, panelAnalisis, rejillaAnalisis } from "./TarjetaAnalisis";
import { TYPE_LABEL_ES } from "./TipoCombate";
import { nombreZona } from "./formato";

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
    <div className={panelAnalisis}>
      {candidatePool.candidates.length === 0 &&
        <EstadoVacio titulo="Sin capturas recomendadas en este tramo."/>}
      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        {candidatePool.candidates.length>0 && tramo.cap !== null && (
          <span className="text-xs text-slate-400">
            Evoluciones hasta el Nv. {tramo.cap}
          </span>
        )}
      </div>
      <div className={rejillaAnalisis}>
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
            <TarjetaAnalisis key={c.name} nombre={nombreUsado} sprite={sprite} tipos={c.types}
              destacados={c.offensiveHits} corona={c.hitsAce} tono={c.hitsAce ? "destacado" : "neutro"}
              etiqueta={c.bst >= BST_POTENTE && (
                <span title={`${c.bst} de suma de estadísticas base`}
                  className="flex items-center gap-1 rounded-md bg-violet-500/15 px-1.5 py-0.5 text-xs font-bold tabular-nums text-violet-300">
                  <TrendingUp className="size-3"/>{c.bst}
                </span>
              )}
              pie={<div className="mt-auto flex items-center gap-1 rounded-md bg-sky-950/60 px-2 py-1 text-xs text-sky-200">
                <MapPin className="size-3 shrink-0"/>
                <span className="break-words">{c.zoneNames.map(nombreZona).join(", ")}</span>
              </div>}>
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
                        <InfoIcon className="h-2.5 w-2.5 shrink-0 text-slate-400" />
                      )}
                    </div>
                  )}
            </TarjetaAnalisis>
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
