import { useGuideGame } from "@/games/context";
import { battleSlot } from "@/components/shared/combate/gameEffects";
import { EstadoVacio } from "../shared/EstadoVacio";
import { riesgoPorTipo, resolverDefensa } from "../shared/combate/defensa";
import { habilidadActiva } from "../shared/equipamiento";
import { tipos as tiposDe } from "../shared/combate/equipo";
import { useActiveTeam } from "../team-builder/hooks/useTeamStorage";
import { useBanquillo } from "./useBanquillo";
import { clave, reservaDe } from "./banquillo";
import { ataquesDe } from "./planEquipo";
import type { Partida } from "./usePartidaGuia";
import type { Zone, ZoneTrainer } from "./types";
import type { RivalAnalysis } from "./battlePrep";
import { useSpeciesData } from "./useSpeciesData";
import { TarjetaAnalisis, panelAnalisis, rejillaAnalisis } from "./TarjetaAnalisis";
import { Info, ShieldAlert, Swords } from "lucide-react";
import { TypeBadge, TYPE_LABEL_ES } from "./TipoCombate";

export function PanelBanquillo({ zones, partida, rivales, rivalAnalysis, getSpriteUrl }: {
  zones: Zone[];
  rivales: ZoneTrainer["equipo"];
  rivalAnalysis: RivalAnalysis;
  partida: Partida;
  getSpriteUrl?: (speciesName: string, spriteBase?: string) => string | null;
}) {
  const { id: gameId, guide: {effects} } = useGuideGame();
  const [team] = useActiveTeam(gameId);
  const banco = useBanquillo(partida, team);
  const { getSpeciesInfo } = useSpeciesData();
  const { inverso, attackTypes } = rivalAnalysis;
  const fichas = new Map(zones.flatMap(z => z.pokemon_salvajes).map(p => [p.nombre, p]));
  const reservas = banco.fichas.filter(f => f.puesto === undefined).map(f => {
    const { nombre } = f;
    const ficha = fichas.get(nombre);
    const raw = reservaDe(f, banco.reservas);
    const slot = raw && battleSlot(raw, effects);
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
    return { id: clave(f), nombre, tipos, estimado: !ataques.length, mejor: opciones[0], riesgos, sprite: getSpriteUrl?.(nombre, ficha?.spriteBase) };
  }).sort((a,b) => (b.mejor?.objetivos.length ?? 0) - (a.mejor?.objetivos.length ?? 0));
  return <>
    {!reservas.length && <EstadoVacio titulo="Banquillo vacío" detalle="Cuando tengas reservas, aquí verás cuáles te convienen contra este rival."/>}
    {reservas.length > 0 && (
      <div className={panelAnalisis}>
        <div className={rejillaAnalisis}>
          {reservas.map(({id, nombre, tipos, estimado, mejor, riesgos, sprite})=>(
            <TarjetaAnalisis key={id} nombre={nombre} tipos={tipos} sprite={sprite}
              tono={mejor?.objetivos.length ? "apoyo" : "neutro"}>
              {mejor?.objetivos.length ? (
                <p className="flex items-center gap-1 font-semibold text-emerald-300">
                  <Swords className="size-3 shrink-0"/>
                  <span><TypeBadge type={mejor.tipo}/> tiene ventaja contra {mejor.objetivos.join(", ")}</span>
                </p>
              ) : <p className="text-slate-300">{mejor?.avisos.length ? "La baya amortigua la ventaja de tipo." : mejor ? "Sin ventaja ofensiva por tipo." : "Sin datos de tipos."}</p>}
              {mejor?.avisos.map(aviso=><p key={aviso} className="flex items-center gap-1 text-sky-200"><Info className="size-3 shrink-0"/>{aviso}</p>)}
              {riesgos.length>0 && <p className="flex items-center gap-1 text-amber-300"><ShieldAlert className="size-3 shrink-0"/>Cuidado con {riesgos.map(t=>TYPE_LABEL_ES[t]).join(", ")}.</p>}
              {estimado && tipos.length>0 && <p className="flex items-center gap-1 text-slate-400"><Info className="size-3 shrink-0"/>Estimado por tipo</p>}
            </TarjetaAnalisis>
          ))}
        </div>
      </div>
    )}
  </>;
}
