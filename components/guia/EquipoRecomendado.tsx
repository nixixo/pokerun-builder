import { EstadoVacio } from "../shared/EstadoVacio";
import { useState } from "react";
import { ChevronDown, Users } from "lucide-react";
import { EMPTY_SLOT, useActiveTeam } from "../team-builder/hooks/useTeamStorage";
import { ALL_TYPES, type PokeType } from "../shared/combate/typeChart";
import { defensa } from "../shared/combate/equipo";
import { TYPE_LABEL_ES } from "./TipoCombate";
import { reservaDe } from "./banquillo";
import { optimizar, perfil } from "./planEquipo";
import { Miniatura } from "./PlanVisual";
import type { TrainerMon } from "./types";
import { useBanquillo } from "./useBanquillo";
import { useMoveTypes } from "./useMoveTypes";
import type { Partida } from "./usePartidaZ";
import { usePokemonZSprites } from "./usePokemonZSprites";
import { useSpeciesData } from "./useSpeciesData";

type Props = { partida: Partida; rivales: TrainerMon[]; inverso: boolean };

export function EquipoRecomendado(props: Props) {
  const [abierto, abrir] = useState(false);
  return <div className="my-2 rounded-xl border border-cyan-700/60 bg-cyan-950/30 p-2 text-sm">
    <button aria-expanded={abierto} onClick={()=>abrir(!abierto)}
      className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 font-semibold text-cyan-100 hover:bg-cyan-800/30">
      <Users className="size-5 text-cyan-300"/>Recomendar equipo
      <ChevronDown className={`ml-auto size-4 ${abierto?"rotate-180":""}`}/>
    </button>
    {abierto && <Propuesta {...props}/>}
  </div>;
}

function Propuesta({ partida, rivales, inverso }: Props) {
  const [team] = useActiveTeam("pokemon-z");
  const {fichas,reservas} = useBanquillo(partida,team);
  const {getSpeciesInfo,loaded} = useSpeciesData();
  const {findMove,loaded:listo} = useMoveTypes();
  const {getSpriteUrl} = usePokemonZSprites();
  if (!loaded || !listo) return <p>Cargando datos del combate…</p>;
  const objetivos = rivales.flatMap(r=>{
    const info = getSpeciesInfo(r.especie,r);
    if (!info?.types.length) return [];
    const ataques = r.movimientos.flatMap(nombre=>{
      const m = findMove(nombre);
      return m && m.categoryEn!=="Status" && ALL_TYPES.includes(m.typeApi as PokeType) ? [m.typeApi as PokeType] : [];
    });
    return [{nombre:r.especie, tipos:info.types, ataques:ataques.length?ataques:info.types,
      inverso, habilidad:r.habilidad || info.habilidad || "", objeto:r.objeto || ""}];
  });
  if (!objetivos.length) return <EstadoVacio titulo="Faltan datos del rival"/>;
  const candidatos = fichas.flatMap(f=>{
    if (partida.nuzlocke.activo && !f.zona) return [];
    const info = getSpeciesInfo(f.nombre) ?? getSpeciesInfo(f.nombre.replace(/ Z$/, ""));
    const slot = f.puesto!==undefined ? team[f.puesto] : reservaDe(f,reservas) ?? {
      ...EMPTY_SLOT(), name:f.nombre, types:info?.types ?? [], stats:info?.stats,
      abilities:info?.habilidad ? [info.habilidad] : [],
    };
    if (!slot.types.some(Boolean)) return [];
    return [{f,slot,p:perfil({...slot, stats:slot.stats ?? info?.stats},[objetivos])}];
  });
  if (!candidatos.length) return <EstadoVacio titulo="Sin Pokémon disponibles" detalle="Registra tus capturas para recibir una propuesta."/>;
  const elegidos = optimizar(candidatos.map(c=>c.p),[]);
  return <section aria-label="Equipo recomendado">
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {elegidos.map(i=>{
        const {f,slot,p} = candidatos[i];
        const favorables = objetivos.filter((_,j)=>p.duelos[0][j]);
        const resiste = objetivos.flatMap(r=>r.ataques.filter(t=>defensa(slot,t,inverso,r.habilidad)<1))[0];
        return <li key={i} className="flex min-w-0 flex-col items-center rounded-xl border border-slate-700 bg-slate-950/80 p-2 text-center">
          <Miniatura nombre={f.nombre} url={slot.sprite || getSpriteUrl(f.nombre)}/>
          <strong className="mt-1 max-w-full break-words text-white">{f.nombre}</strong>
          <span className={f.puesto===undefined?"text-xs text-amber-300":"text-xs text-sky-300"}>
            {f.puesto===undefined?"Banquillo":`Titular · ${f.puesto+1}`}
          </span>
          <span className="mt-1 text-xs text-slate-300">{favorables.length ? "Contra "+favorables.map(o=>o.nombre).join(", ") : resiste ? "Resiste "+TYPE_LABEL_ES[resiste] : "Sin ventaja directa"}</span>
        </li>;
      })}
    </ul>
    {elegidos.some(i=>candidatos[i].p.estimado) && <p className="mt-2 text-xs text-slate-300">Sin ataques registrados, se estiman las ventajas por tipo.</p>}
  </section>;
}
