import { usePokemonZSprites } from "./usePokemonZSprites";
import { useEquipoBuilder } from "./useEquipoBuilder";
import { useSpeciesData } from "./useSpeciesData";
import type { ZoneTrainer } from "./types";
import type { RivalAnalysis } from "./battlePrep";
import type { RivalMiembro } from "./equipoVsRival";
import styles from "./nextImportantBattle.module.css";
import { Info as InfoIcon, Swords, Skull, ShieldAlert, TrendingDown, Crown, ArrowUpNarrowWide, TrendingUp } from "lucide-react";
import { TypeBadge, TYPE_LABEL_ES } from "./TipoCombate";
import { ZoneSpriteImg } from "./zoneSpriteImage";
import { VEREDICTO_LABEL, analizarEquipoContraRival, type MiembroContraRival, type Veredicto } from "./equipoVsRival";

// Un color por veredicto, el mismo en el chip y en el borde de la tarjeta, para
// poder barrer los seis sin leer: verde el que gana el combate, rosa el que se
// muere, gris el que no aporta.
const VEREDICTO_TARJETA: Record<Veredicto, string> = {
  clave: "border-emerald-500/40 bg-emerald-500/5",
  sirve: "border-sky-500/30 bg-slate-900/70",
  banquillo: "border-slate-700/50 bg-slate-900/70",
  peligro: "border-rose-500/40 bg-rose-500/5",
};

const VEREDICTO_CHIP: Record<Veredicto, string> = {
  clave: "border-emerald-400/40 bg-emerald-400/15 text-emerald-300",
  sirve: "border-sky-400/40 bg-sky-400/15 text-sky-300",
  banquillo: "border-slate-600/50 bg-slate-800/50 text-slate-400",
  peligro: "border-rose-400/40 bg-rose-400/15 text-rose-300",
};

const VEREDICTO_MOTIVO: Record<Veredicto, string> = {
  clave: "Le pega a varios del equipo rival, o al as sin arriesgar nada.",
  sirve: "Tiene algo que aportar, pero no decide el combate por sí solo.",
  banquillo: "Ni ventaja de tipo ni riesgo: aquí no cambia nada.",
  peligro: "El rival le pega x4 y él no devuelve nada. Sacarlo es regalar un turno.",
};

function ResumenEquipo({ resumen, nombreAs }: {
  resumen: ReturnType<typeof analizarEquipoContraRival>["resumen"];
  nombreAs: string | null;
}) {
  return (
    <section aria-label="Resumen de tu equipo" className="mt-3 overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900/65">
      {resumen.sinRespuesta.length > 0 && (
        <div className="flex items-start gap-3 border-b border-amber-400/20 bg-amber-400/10 px-3.5 py-3">
          <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-300" />
          <div>
            <h3 className="text-sm font-semibold text-amber-200">Sin resistencia frente a sus ataques</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-300">Nadie de tu equipo resiste <span className="font-semibold text-amber-200">{resumen.sinRespuesta.map((t) => TYPE_LABEL_ES[t]).join(", ")}</span>.</p>
          </div>
        </div>
      )}
      {resumen.debilidades.length > 0 && (
        <div className="px-3.5 py-3">
          <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-slate-200"><ShieldAlert aria-hidden="true" className="size-4 text-rose-300" />Debilidades compartidas</h3>
          <div className="flex flex-wrap gap-1.5">
            {resumen.debilidades.map(({ tipo, cuantos, loTieneElRival }) => (
              <span key={tipo} title={loTieneElRival ? "Este rival ataca de este tipo." : "Este rival no ataca de este tipo."}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium ${loTieneElRival ? "border-rose-400/35 bg-rose-400/10 text-rose-200" : "border-slate-700 bg-slate-950/40 text-slate-400"}`}>
                {loTieneElRival && <Skull aria-hidden="true" className="size-3" />}
                {TYPE_LABEL_ES[tipo]} <span className="border-l border-current/20 pl-1.5 font-bold tabular-nums">×{cuantos}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      {(resumen.statsFlojas.length > 0 || (nombreAs && resumen.masLentosQueAs > 0)) && (
        <div className={`grid divide-y divide-slate-700/60 border-t border-slate-700/60 ${resumen.statsFlojas.length > 0 && nombreAs && resumen.masLentosQueAs > 0 ? "sm:grid-cols-2 sm:divide-x sm:divide-y-0" : ""}`}>
          {resumen.statsFlojas.length > 0 && (
            <div className="px-3.5 py-3">
              <h3 className="flex items-center gap-2 text-[13px] font-semibold text-slate-200"><TrendingDown aria-hidden="true" className="size-4 text-sky-300" />Stats base más bajas</h3>
              <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-2">
                {resumen.statsFlojas.map((stat) => (
                  <div key={stat.key}>
                    <span className="block text-xl font-semibold tabular-nums text-slate-100"><span className="text-sm text-slate-500">~</span>{stat.avg}</span>
                    <span className="text-xs text-slate-400">{stat.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {nombreAs && resumen.masLentosQueAs > 0 && (
            <div className="px-3.5 py-3">
              <h3 className="flex items-center gap-2 text-[13px] font-semibold text-slate-200"><ArrowUpNarrowWide aria-hidden="true" className="size-4 text-amber-300" />Velocidad base</h3>
              <p className="mt-2.5 text-xl font-semibold tabular-nums text-slate-100">{resumen.masLentosQueAs}<span className="ml-1 text-sm font-normal text-slate-400">de {resumen.conStats}</span></p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">Por debajo de <NombreAs nombre={nombreAs} /></p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * El as del rival, nombrado y destacado. Antes ponía "el as" en gris, igual que
 * el resto de la frase: el Pokémon que decide el combate quedaba escondido en
 * medio de una línea de diez palabras.
 *
 * Con corona y no con estrella a propósito: la corona ya es el símbolo del as en
 * este banner (la línea "As del equipo" y el distintivo de las tarjetas de
 * captura la usan), y meter un segundo icono para lo mismo se lee como si fueran
 * dos cosas distintas.
 */
function NombreAs({ nombre }: { nombre: string }) {
  return (
    <span className="inline-flex items-center gap-0.5 align-baseline font-extrabold uppercase tracking-wide text-amber-300">
      <Crown className="h-2.5 w-2.5 shrink-0" />
      {nombre}
    </span>
  );
}

/**
 * Ficha de un miembro de TU equipo contra este rival. Misma retícula que las
 * tarjetas de captura, para que las dos pestañas se lean igual.
 */
function TarjetaMiembro({
  analisis,
  nombreAs,
  esBoss,
}: {
  analisis: MiembroContraRival;
  nombreAs: string | null;
  esBoss: boolean;
}) {
  const { miembro, veredicto } = analisis;
  const { getSpriteUrl } = usePokemonZSprites();
  const sprite = miembro.sprite || (miembro.esFake ? null : getSpriteUrl(miembro.nombre));
  // En un combate contra un Pokémon suelto, el "as" ES el rival entero: decir
  // "pega x2 a 1, incluido el as" es dar dos veces el mismo dato.
  const as = nombreAs ? <NombreAs nombre={nombreAs} /> : <span className="font-bold text-amber-300">el as</span>;
  return (
    <div className={`flex h-full flex-col gap-2 rounded-lg border p-2.5 ${VEREDICTO_TARJETA[veredicto]}`}>
      <div className="flex items-start gap-2.5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-slate-950/60 ring-1 ring-slate-700/40">
          {sprite ? (
            <ZoneSpriteImg
              rawUrl={sprite}
              alt={miembro.nombre}
              className="h-12 w-12 object-contain [image-rendering:pixelated]"
            />
          ) : (
            <span className="text-[11px] text-slate-600">?</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-1.5">
            <span className="min-w-0 break-words text-[13px] font-bold text-slate-100">{miembro.nombre}</span>
            <span
              title={VEREDICTO_MOTIVO[veredicto]}
              className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${VEREDICTO_CHIP[veredicto]}`}
            >
              {VEREDICTO_LABEL[veredicto]}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {miembro.tipos.map((t) => (
              <TypeBadge key={t} type={t} />
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1 border-t border-slate-800/70 pt-1.5 text-xs leading-snug">
        {analisis.golpeaA > 0 && (
          <div className="flex items-center gap-1 font-semibold text-emerald-300/90">
            <Swords className="h-2.5 w-2.5 shrink-0" />
            <span className="min-w-0 break-words">
              {esBoss ? <>×2 contra {as}</> : (
                <>
                  ×2 contra {analisis.golpeaA} {analisis.golpeaA===1?"rival":"rivales"}
                  {analisis.golpeaAs ? <>, incluido {as}</> : null}
                </>
              )}
              {analisis.conQue ? ` · ${analisis.conQue.nombre}` : ""}
            </span>
          </div>
        )}
        {analisis.golpeaA === 0 && analisis.golpeaAs && (
          <div className="flex items-center gap-1 font-semibold text-emerald-300/90">
            <Swords className="h-2.5 w-2.5 shrink-0" />
            <span className="min-w-0 break-words">×2 contra {as}</span>
          </div>
        )}
        {analisis.x4.length > 0 ? (
          <div className="flex items-center gap-1 font-semibold text-rose-300/90">
            <Skull className="h-2.5 w-2.5 shrink-0" />
            <span className="min-w-0 break-words">Recibe ×4 de {analisis.x4.map((t) => TYPE_LABEL_ES[t]).join(", ")}</span>
          </div>
        ) : (
          analisis.enRiesgo.length > 0 && (
            <div className="flex items-center gap-1 text-rose-300/80">
              <ShieldAlert className="h-2.5 w-2.5 shrink-0" />
              <span className="min-w-0 break-words">Recibe ×2 de {analisis.enRiesgo.map((t) => TYPE_LABEL_ES[t]).join(", ")}</span>
            </div>
          )
        )}
        {analisis.masRapidoQueAs === false && (
          <div className="flex items-center gap-1 text-amber-300/80">
            <TrendingDown className="h-2.5 w-2.5 shrink-0" />
            <span className="min-w-0 break-words">más lento que {as}</span>
          </div>
        )}
        {/* Los dos avisos de "por dónde pegas". El primero es un fallo del set
            que se arregla en el Builder; el segundo es de este combate. */}
        {analisis.ladoFlojo && (
          <div className="flex items-center gap-1 text-amber-300/80">
            <InfoIcon className="h-2.5 w-2.5 shrink-0" />
            <span className="min-w-0 break-words">
              ataca {analisis.ladoFlojo === "fisico" ? "en físico" : "en especial"} con la stat más floja
            </span>
          </div>
        )}
        {analisis.ladoRival === "muro" && (
          <div className="flex items-center gap-1 text-amber-300/80">
            <ShieldAlert className="h-2.5 w-2.5 shrink-0" />
            <span className="min-w-0 break-words">pega por donde el rival aguanta</span>
          </div>
        )}
        {analisis.ladoRival === "bueno" && (
          <div className="flex items-center gap-1 text-sky-300/90">
            <TrendingUp className="h-2.5 w-2.5 shrink-0" />
            <span className="min-w-0 break-words">pega por donde el rival es blando</span>
          </div>
        )}
        {analisis.soloPorTipo && (
          <div className="flex items-center gap-1 text-slate-400">
            <InfoIcon className="h-2.5 w-2.5 shrink-0" />
            <span className="min-w-0 break-words">Estimado por tipo</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function PanelEquipo({ rivales: rivalesVisibles, rivalAnalysis, esBoss }: {
  rivales: ZoneTrainer["equipo"];
  rivalAnalysis: RivalAnalysis;
  esBoss: boolean;
}) {
  const equipo = useEquipoBuilder();
  const { getSpeciesInfo } = useSpeciesData();
  const rivales: RivalMiembro[] = rivalesVisibles
    .map((m): RivalMiembro | null => {
      const info = getSpeciesInfo(m.especie, m);
      if (!info) return null;
      return {
        habilidad: m.habilidad || info.habilidad, objeto: m.objeto,
        nombre: m.especie,
        tipos: info.types,
        stats: info.stats,
        nivel: Number.parseInt(m.nivel, 10) || 0,
      };
    })
    .filter((r): r is RivalMiembro => r !== null);
  const as = rivalAnalysis.ace
    ? {
        habilidad: rivalAnalysis.ace.habilidad, objeto: rivalAnalysis.ace.objeto,
        nombre: rivalAnalysis.ace.name,
        tipos: rivalAnalysis.ace.types,
        stats: getSpeciesInfo(rivalAnalysis.ace.name)?.stats ?? null,
      }
    : null;

  const equipoAnalisis = equipo.miembros.length && rivales.length ? analizarEquipoContraRival(
    equipo.miembros,
    rivales,
    rivalAnalysis.attackTypes,
    as,
    rivalAnalysis.inverso
  ) : null;

  return (
    <div className="mt-3 rounded-xl border border-emerald-500/20 bg-slate-950/40 p-3">

      {/* Sin equipo guardado no se puede analizar nada, pero decirlo es más
          útil que esconder la pestaña: el dato existe, solo hay que armarlo. */}
      {!equipoAnalisis && (
        <p className="flex items-center gap-1.5 rounded-lg border border-slate-800/70 bg-slate-950/40 px-3 py-2.5 text-xs text-slate-400">
          <InfoIcon className="h-3 w-3 shrink-0" />
          {equipo.miembros.length ? "Faltan datos del rival." : "Añade un Pokémon al equipo para comparar."}
        </p>
      )}

      {equipoAnalisis && (
        <>
          <div className={styles.cards}>
            {equipoAnalisis.orden.map((a) => (
              <TarjetaMiembro
                key={a.miembro.indice}
                analisis={a}
                nombreAs={rivalAnalysis?.ace?.name ?? null}
                esBoss={esBoss}
              />
            ))}
          </div>

          <ResumenEquipo resumen={equipoAnalisis.resumen} nombreAs={rivalAnalysis?.ace?.name ?? null} />
        </>
      )}
    </div>
  );
}
