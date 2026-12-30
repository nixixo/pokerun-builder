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
        <span className="px-1 text-center text-xs font-semibold text-slate-300">
          {esBoss ? "Jefe" : `${rivales.length} Pokémon`}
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
  const consejos = trainer.notas?.replace(/^\s*Consejos de batalla:?\s*/i,"").trim();
  return <>
    {!consejos && !rivalAnalysis?.ace && !rivalAnalysis?.sharedWeaknesses.length && !rivalAnalysis?.weakestStats.length &&
      <p className="text-sm text-slate-300">Debilidades desconocidas.</p>}
    {/* ── Análisis del rival: debilidades compartidas + as + stats flojas ── */}
    {rivalAnalysis && (rivalAnalysis.sharedWeaknesses.length > 0 || rivalAnalysis.weakestStats.length > 0 || rivalAnalysis.ace) && (
      <div className="mt-3 rounded-xl border border-red-500/20 bg-slate-950/40 p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.12em] text-red-300/90">
          <ShieldAlert className="h-3.5 w-3.5" />
          Puntos débiles
        </div>

        {rivalAnalysis.sharedWeaknesses.length > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {rivalAnalysis.sharedWeaknesses.map(({ type, count }) => (
              <span key={type} className="flex items-center gap-1">
                <TypeBadge type={type} />
                <span className="text-xs font-semibold text-slate-200">×{count}</span>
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
                {s.label} ≈ {s.avg}
              </span>
            ))}
          </div>
        )}

        {/* "As del equipo" solo tiene sentido si hay equipo: en un combate
            contra un Pokémon suelto, el as sería él mismo y ya está arriba.
            Sus debilidades sí se muestran, pero sin la corona ni el rótulo. */}
        {rivalAnalysis.ace && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-500/20 bg-amber-500/5 p-2 text-sm text-slate-300">
            {!esBoss && <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
            {!esBoss && (
              <span>
                <span className="font-bold text-slate-200">{rivalAnalysis.ace.name}</span> (Nv. {rivalAnalysis.ace.level})
              </span>
            )}
            {rivalAnalysis.aceWeaknesses.length > 0 && (
              <span className="flex flex-wrap items-center gap-1">
                Débil a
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
    {consejos && <details className="mt-3 rounded-xl border border-sky-800/50 bg-sky-950/20 px-3 text-sm">
      <summary className="cursor-pointer py-3 font-semibold text-sky-200">Consejos de batalla</summary>
      <p className="pb-3 leading-relaxed text-slate-200">{consejos}</p>
    </details>}
  </>;
}
