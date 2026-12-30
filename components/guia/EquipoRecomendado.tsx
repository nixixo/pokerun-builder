import { EstadoVacio } from "../shared/EstadoVacio";
import { useState } from "react";
import { ChevronDown, Users } from "lucide-react";
import { EMPTY_SLOT, useActiveTeam } from "../team-builder/hooks/useTeamStorage";
import { habilidadActiva } from "../shared/equipamiento";
import { useFichaCombate } from "../shared/useFichaCombate";
import { getGameCatalog } from "../team-builder/data/gameCatalog";
import { useCollectibleProgress } from "./useCollectibleProgress";
import { disponibles, preparar } from "./prepararEquipo";
import { TYPE_COLORS } from "./typeColors";
import type { Move } from "../team-builder/types";
import type { Combatiente } from "./estrategia";
import { defensa, tipos } from "../shared/combate/equipo";
import { TYPE_LABEL_ES } from "./TipoCombate";
import { reservaDe } from "./banquillo";
import { optimizar, perfil } from "./planEquipo";
import { Miniatura } from "./PlanVisual";

import { useBanquillo } from "./useBanquillo";
import { useMoveTypes } from "./useMoveTypes";
import type { Partida } from "./usePartidaZ";
import { usePokemonZSprites } from "./usePokemonZSprites";
import { useSpeciesData } from "./useSpeciesData";

const useLearnsets = getGameCatalog("pokemon-z")!.useLearnsets;
type Props = Pick<Combatiente,"clima"|"terreno"> & {
  partida: Partida; rivales: Combatiente[]; inverso: boolean; entrada:boolean; nivel:number;
  condiciones:Record<string,Pick<Combatiente,"ps"|"estado"|"consumido"|"impactos"|"seguro"|"bajas">>;
  evoluciones:(nombre:string)=>number;
  clasificar:(lista:Move[])=>Pick<Combatiente,"ataques"|"otros">;
};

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

function Propuesta({ partida, rivales, inverso, nivel, entrada, condiciones, clima, terreno, evoluciones, clasificar }: Props) {
  const ficha = useFichaCombate();
  const {checked} = useCollectibleProgress("mts");
  const {datos,cargando,error} = useLearnsets();
  const [team] = useActiveTeam("pokemon-z");
  const {fichas,reservas} = useBanquillo(partida,team);
  const {getSpeciesInfo,loaded} = useSpeciesData();
  const {findMove,porCodigo,loaded:listo} = useMoveTypes();
  const {getSpriteUrl,idEspecie} = usePokemonZSprites();
  if (!loaded || !listo || cargando) return <p>Cargando datos del combate…</p>;
  const mts = new Map<string,string>();
  for(const zona of partida.zones) for(const mt of zona.mts) {
    if(!checked.has(mt.id)) continue;
    const m=findMove(mt.movimiento);
    if(m) mts.set(m.internalName,mt.numero);
  }
  const objetivos = rivales.map(r=>({
    ...r, inverso, ataques:r.ataques.length?r.ataques.map(a=>a.tipo):r.tipos,
  }));
  if (!objetivos.length) return <EstadoVacio titulo="Faltan datos del rival"/>;
  const candidatos = fichas.flatMap(f=>{
    if (partida.nuzlocke.activo && !f.zona) return [];
    const info = getSpeciesInfo(f.nombre) ?? getSpeciesInfo(f.nombre.replace(/ Z$/, ""));
    const base = f.puesto!==undefined ? team[f.puesto] : reservaDe(f,reservas) ?? {
      ...EMPTY_SLOT(), name:f.nombre, types:info?.types ?? [], stats:info?.stats,
      abilities:info?.habilidad ? [info.habilidad] : [],
    };
    const slot = ficha({...base,stats:base.stats ?? info?.stats});
    if (!slot.types.some(Boolean) || !slot.stats) return [];
    const id = / Galar$/i.test(f.nombre) ? undefined : idEspecie(f.nombre);
    const registro = id && datos?.[id];
    const opciones = f.puesto===undefined && registro
      ? disponibles(registro,nivel,mts,porCodigo,slot.moves) : [];
    const mon:Combatiente = {
      ...condiciones["a"+f.puesto+slot.name], clima, terreno, evoluciones:evoluciones(slot.name),
      nombre:slot.name,tipos:tipos(slot),stats:slot.stats,nivel,habilidad:habilidadActiva(slot) ?? "",
      objeto:slot.heldItem ?? "", ...clasificar(slot.moves)
    };
    const {elegidos,retirados,cruces}=preparar(mon,rivales,opciones,inverso,entrada,clasificar);
    const p=perfil({...slot,moves:[...slot.moves.filter(m=>m.name && !retirados.includes(m.nameEs || m.name)),...elegidos.map(o=>o.movimiento)]},[objetivos]);
    if(!p.estimado || mon.otros.length>0) cruces.forEach((c,j)=>{
      const golpe=c.ataques[0];
      const riesgo=c.peligros[0]?.max ?? 0;
      const seguro=c.velocidadRelativa>0 && golpe?.min>=(rivales[j].ps ?? 100);
      const valor=Math.max(0,(golpe?.valor ?? 0)-(golpe?.coste ?? 0)*0.4);
      p.calidad[j]=valor*(seguro?1:Math.max(.1,1-riesgo/120)) + Math.max(0,50-riesgo)*.25;
      p.duelos[0][j]=valor>0 && (seguro || (riesgo<(mon.ps ?? 100) && valor>=Math.max(35,riesgo)));
    });
    return [{f,slot,p,sugerencias:elegidos,retirados}];
  });
  if (!candidatos.length) return <EstadoVacio titulo="Sin Pokémon disponibles" detalle="Registra tus capturas para recibir una propuesta."/>;
  const elegidos = optimizar(candidatos.map(c=>c.p),[]);
  return <section aria-label="Equipo recomendado">
    <div className="mb-2 flex flex-wrap gap-2 text-xs text-sky-200">
      <span className="rounded-lg bg-sky-950 px-2 py-1">Hasta Nv. {nivel}</span>
      <span className="rounded-lg bg-sky-950 px-2 py-1">{mts.size} MT identificadas</span>
    </div>
    {error && <EstadoVacio titulo="No se pudieron consultar los movimientos por nivel y MT"/>}
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {elegidos.map(i=>{
        const {f,slot,p,sugerencias,retirados} = candidatos[i];
        const favorables = objetivos.filter((_,j)=>p.duelos[0][j]);
        const resiste = objetivos.flatMap(r=>r.ataques.filter(t=>defensa(slot,t,inverso,r.habilidad)<1))[0];
        return <li key={i} className="flex min-w-0 flex-col items-center rounded-xl border border-slate-700 bg-slate-950/80 p-2 text-center">
          <Miniatura nombre={f.nombre} url={slot.sprite || getSpriteUrl(f.nombre)}/>
          <strong className="mt-1 max-w-full break-words text-white">{f.nombre}</strong>
          <span className={f.puesto===undefined?"text-xs text-amber-300":"text-xs text-sky-300"}>
            {f.puesto===undefined?"Banquillo":`Titular · ${f.puesto+1}`}
          </span>
          <span className="mt-1 text-xs text-slate-300">{favorables.length ? "Contra "+favorables.map(o=>o.nombre).join(", ") : resiste ? "Resiste "+TYPE_LABEL_ES[resiste] : "Sin ventaja directa"}</span>
          {sugerencias.map(({movimiento:m,origen})=><span key={m.name} style={{borderLeftColor:TYPE_COLORS[m.type || ""]}}
            className="mt-1 w-full break-words rounded-md border-l-4 bg-slate-800 px-1 py-1 text-xs">
            {m.name} <span className="block text-cyan-200">{origen}</span>
          </span>)}
          {!!retirados.length && <span className="mt-1 text-xs text-amber-200">En lugar de {retirados.join(", ")}</span>}
        </li>;
      })}
    </ul>
    {elegidos.some(i=>candidatos[i].sugerencias.length>0) && <p className="mt-2 text-xs text-sky-200">Ataques sugeridos para el banquillo. No se equipan automáticamente.</p>}
    {elegidos.some(i=>candidatos[i].p.estimado) && <p className="mt-2 text-xs text-slate-300">Sin ataques registrados, se estiman las ventajas por tipo.</p>}
  </section>;
}
