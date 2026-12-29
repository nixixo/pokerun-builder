import { Info as InfoIcon, UserRound, Skull, ShieldAlert, TrendingDown, Crown } from "lucide-react";
import type { ZoneTrainer } from "./types";
import type { RivalAnalysis } from "./battlePrep";
import { TypeBadge } from "./TipoCombate";
import { MonCard } from "./monCard";
import { getTrainerSpriteUrl } from "./trainerSprites";
import styles from "./nextImportantBattle.module.css";

export function PanelRival({ trainer, zona, rivales, getSpriteUrl }: {
  trainer: ZoneTrainer;
  zona: string;
  rivales: ZoneTrainer["equipo"];
  getSpriteUrl?: (speciesName: string, spriteBase?: string) => string | null;
}) {
  const spriteEntrenador = getTrainerSpriteUrl(trainer.nombre, zona);
  const esBoss = Boolean(trainer.esBoss);
  return (
    <div className={styles.roster}>
      <div
        className={`${styles.trainer} flex shrink-0 items-center justify-center gap-1.5 rounded-xl border bg-slate-950/60 ${
          esBoss ? "border-amber-500/25" : "border-red-500/20"
        }`}
      >
        {/* Los sprites de entrenador son retratos verticales (102x154), así
            que van a lo alto y sin recorte circular: metidos en un círculo de
            64 px no se distingue quién es. */}
        {spriteEntrenador ? (
          <img
            src={spriteEntrenador}
            alt={trainer.nombre}
            className={`${styles.trainerSprite} object-contain [image-rendering:pixelated]`}
          />
        ) : (
          <span
            className={`flex h-16 w-16 items-center justify-center rounded-full ring-1 ${
              esBoss ? "bg-amber-500/10 ring-amber-500/25" : "bg-red-500/10 ring-red-500/25"
            }`}
          >
            {esBoss ? (
              <Skull className="h-9 w-9 text-amber-300/80" />
            ) : (
              <UserRound className="h-9 w-9 text-red-300/80" />
            )}
          </span>
        )}
        <span className="px-1 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          {esBoss ? "Jefe" : "Entrenador"}
        </span>
      </div>

      <div className={styles.cards}>
      {rivales.map((m, j) => (
        <MonCard key={`${m.especie}-${j}`} mon={m} getSpriteUrl={getSpriteUrl} variante="banner" />
      ))}
      </div>
    </div>
  );
}

export function ClavesRival({ trainer, rivalAnalysis }: {
  trainer: ZoneTrainer;
  rivalAnalysis: RivalAnalysis;
}) {
  const esBoss = Boolean(trainer.esBoss);
  return <>
    {trainer.notas && <div className="mt-3 flex items-start gap-2 border-t border-slate-700/50 pt-3 text-[13px] leading-relaxed text-slate-300"><InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-slate-500" /><p>{trainer.notas}</p></div>}
    {!trainer.notas && !rivalAnalysis?.ace && !rivalAnalysis?.sharedWeaknesses.length && !rivalAnalysis?.weakestStats.length &&
      <p className="text-sm text-slate-300">No hay datos de debilidades para este combate.</p>}
    {/* ── Análisis del rival: debilidades compartidas + as + stats flojas ── */}
    {rivalAnalysis && (rivalAnalysis.sharedWeaknesses.length > 0 || rivalAnalysis.weakestStats.length > 0 || rivalAnalysis.ace) && (
      <div className="mt-3 rounded-xl border border-red-500/20 bg-slate-950/40 p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.12em] text-red-300/90">
          <ShieldAlert className="h-3.5 w-3.5" />
          {esBoss ? "Puntos débiles" : "Puntos débiles del equipo rival"}
        </div>

        {rivalAnalysis.sharedWeaknesses.length > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {rivalAnalysis.sharedWeaknesses.map(({ type, count }) => (
              <span key={type} className="flex items-center gap-1">
                <TypeBadge type={type} />
                <span className="text-[12px] text-slate-500">×{count}</span>
              </span>
            ))}
          </div>
        )}

        {rivalAnalysis.weakestStats.length > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {rivalAnalysis.weakestStats.map((s) => (
              <span
                key={s.key}
                className="flex items-center gap-1 rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-[13px] font-semibold text-orange-300"
              >
                <TrendingDown className="h-3 w-3 shrink-0" />
                {s.label} floja (~{s.avg})
              </span>
            ))}
          </div>
        )}

        {/* "As del equipo" solo tiene sentido si hay equipo: en un combate
            contra un Pokémon suelto, el as sería él mismo y ya está arriba.
            Sus debilidades sí se muestran, pero sin la corona ni el rótulo. */}
        {rivalAnalysis.ace && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
            {!esBoss && <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
            {!esBoss && (
              <span>
                As del equipo: <span className="font-bold text-slate-200">{rivalAnalysis.ace.name}</span> (Nv. {rivalAnalysis.ace.level})
              </span>
            )}
            {rivalAnalysis.aceWeaknesses.length > 0 && (
              <span className="flex flex-wrap items-center gap-1">
                {esBoss ? "Débil a" : "— débil a"}
                {rivalAnalysis.aceWeaknesses.map((t) => (
                  <TypeBadge key={t} type={t} />
                ))}
              </span>
            )}
          </div>
        )}

        {rivalAnalysis.unmatchedNames.length > 0 && (
          <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-400">
            <InfoIcon className="h-2.5 w-2.5 shrink-0" />
            Cobertura parcial: sin datos de {rivalAnalysis.unmatchedNames.join(", ")}.
          </p>
        )}
      </div>
    )}
  </>;
}
