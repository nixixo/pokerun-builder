import { EstadoVacio } from "../shared/EstadoVacio";
import { riesgoPorTipo, resolverDefensa } from "../shared/combate/defensa";
import { habilidadActiva } from "../shared/equipamiento";
import { tipos as tiposDe } from "../shared/combate/equipo";
import { useActiveTeam } from "../team-builder/hooks/useTeamStorage";
import { useBanquillo } from "./useBanquillo";
import { clave, reservaDe } from "./banquillo";
import { ataquesDe } from "./planEquipo";
import type { Partida } from "./usePartidaZ";
import type { Zone, ZoneTrainer } from "./types";
import type { RivalAnalysis } from "./battlePrep";
import { useSpeciesData } from "./useSpeciesData";
import { ZoneSpriteImg } from "./zoneSpriteImage";
import { TypeBadge, TYPE_LABEL_ES } from "./TipoCombate";

export function PanelBanquillo({ zones, partida, rivales, rivalAnalysis, getSpriteUrl }: {
  zones: Zone[];
  rivales: ZoneTrainer["equipo"];
  rivalAnalysis: RivalAnalysis;
  partida: Partida;
  getSpriteUrl?: (speciesName: string, spriteBase?: string) => string | null;
}) {
  const [team] = useActiveTeam("pokemon-z");
  const banco = useBanquillo(partida, team);
  const { getSpeciesInfo } = useSpeciesData();
  const { inverso, attackTypes } = rivalAnalysis;
  const fichas = new Map(zones.flatMap(z => z.pokemon_salvajes).map(p => [p.nombre, p]));
  const reservas = banco.fichas.filter(f => f.puesto === undefined).map(f => {
    const { nombre } = f;
    const ficha = fichas.get(nombre);
    const slot = reservaDe(f, banco.reservas);
    const info = getSpeciesInfo(nombre, ficha);
    const tipos = slot?.types.some(Boolean) ? tiposDe(slot) : info?.types ?? [];
    const habilidad = slot ? habilidadActiva(slot) : info?.habilidad;
    const defensor = { tipos, habilidad, objeto: slot?.heldItem };
    const ataques = slot ? ataquesDe(slot) : [];
    const opciones = (ataques.length ? ataques : tipos).map(tipo => {
      const objetivos: string[] = [];
      const avisos: string[] = [];
      for (const r of rivales) {
        const rival = getSpeciesInfo(r.especie, r);
        if (!rival) continue;
        const golpe = resolverDefensa(tipo, {
          tipos: rival.types, habilidad: r.habilidad || rival.habilidad, objeto: r.objeto,
        }, { inverso, atacante: habilidad ?? "" });
        if (golpe.recibido >= 2) objetivos.push(r.especie);
        if (golpe.baya && golpe.efectividad > 1) {
          avisos.push(`La ${r.objeto} de ${r.especie} reduce a la mitad el primer golpe de ${TYPE_LABEL_ES[tipo]}.`);
        }
      }
      return { tipo, objetivos, avisos };
    }).sort((a,b) => b.objetivos.length - a.objetivos.length || b.avisos.length - a.avisos.length);
    const riesgos = attackTypes.filter(a => riesgoPorTipo(a, defensor, inverso) > 1).map(a => a.type);
    return { id: clave(f), nombre, estimado: !ataques.length, mejor: opciones[0], riesgos, sprite: getSpriteUrl?.(nombre, ficha?.spriteBase) };
  }).sort((a,b) => (b.mejor?.objetivos.length ?? 0) - (a.mejor?.objetivos.length ?? 0));
  return <>
    {!reservas.length && <EstadoVacio titulo="Banquillo vacío" detalle="Cuando tengas reservas, aquí verás cuáles te convienen contra este rival."/>}
    {reservas.length > 0 && (
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-2 text-sm">

        {reservas.map(({ id, nombre, estimado, mejor, riesgos, sprite }) => (
          <div key={id} className="flex items-start gap-2 rounded-xl border border-slate-700 bg-gradient-to-br from-slate-800/70 to-slate-950 p-3">
            <ZoneSpriteImg rawUrl={sprite} alt={nombre} className="size-14 shrink-0 rounded-xl bg-radial from-sky-800/40 to-slate-950/80 p-1 ring-1 ring-sky-300/15 object-contain [image-rendering:pixelated]" />
            <div className="min-w-0 text-xs"><strong className="text-sm">{nombre}</strong>{estimado && <span className="ml-2 rounded bg-slate-700 px-1.5 py-0.5 text-slate-200">Por tipo</span>}
              <p className="mt-1.5 text-slate-300">{mejor?.objetivos.length
                ? <><TypeBadge type={mejor.tipo}/> <span className="text-emerald-200">tiene ventaja contra {mejor.objetivos.join(", ")}</span></>
                : mejor?.avisos.length ? "La baya amortigua la ventaja de tipo." : mejor ? "Sin ventaja ofensiva por tipo." : "Sin datos de tipos."}</p>
              {mejor?.avisos.length > 0 && <p className="text-sky-200">{mejor.avisos.join(" ")}</p>}
              {riesgos.length > 0 && <p className="mt-2 border-t border-slate-700 pt-1.5 text-amber-200">Cuidado con {riesgos.map(t => TYPE_LABEL_ES[t]).join(", ")}.</p>}
            </div>
          </div>
        ))}
      </div>
    )}
  </>;
}
