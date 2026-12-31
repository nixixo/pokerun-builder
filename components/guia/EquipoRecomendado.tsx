import { useGuideGame } from "@/games/context";
import { battleSlot } from "@/components/shared/combate/gameEffects";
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
import { tipos } from "../shared/combate/equipo";
import { PlanPorRival, type Candidato } from "./PlanPorRival";
import { reservaDe, especieEquipo } from "./banquillo";
import { optimizar, perfilSimulado, type Refuerzo } from "./planEquipo";
import { Miniatura } from "./PlanVisual";

import { useBanquillo } from "./useBanquillo";
import { useMoveTypes } from "./useMoveTypes";
import type { Partida } from "./usePartidaGuia";
import { useGuideSprites } from "./useGuideSprites";
import { useSpeciesData } from "./useSpeciesData";


type Props = Pick<Combatiente,"clima"|"terreno"> & {
  partida: Partida; rivales: Combatiente[]; inverso: boolean; entrada:boolean; nivel:number;
  condiciones:Record<string,Pick<Combatiente,"ps"|"estado"|"consumido"|"impactos"|"seguro"|"bajas">>;
  evoluciones:(nombre:string)=>number;
  clasificar:(lista:Move[])=>Pick<Combatiente,"ataques"|"otros">;
};

export function EquipoRecomendado(props: Props) {
  const [abierto, abrir] = useState<boolean|null>(null);
  return <div className="my-2 rounded-xl border border-cyan-700/60 bg-cyan-950/30 p-2 text-sm">
    <button aria-expanded={!!abierto} onClick={()=>abrir(!abierto)}
      className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 font-semibold text-cyan-100 hover:bg-cyan-800/30">
      <Users className="size-5 text-cyan-300"/>Recomendar equipo
      <ChevronDown className={`ml-auto size-4 ${abierto?"rotate-180":""}`}/>
    </button>
    {abierto!==null && <div hidden={!abierto}><Propuesta {...props}/></div>}
  </div>;
}

function Propuesta({ partida, rivales, inverso, nivel, entrada, condiciones, clima, terreno, evoluciones, clasificar }: Props) {
  const ficha = useFichaCombate();
  const {checked} = useCollectibleProgress("mts");
  const { id: gameId, guide: {effects} } = useGuideGame();
  const useLearnsets = getGameCatalog(gameId)!.useLearnsets;
  const {datos,cargando,error} = useLearnsets();
  const [team] = useActiveTeam(gameId);
  const {fichas,reservas} = useBanquillo(partida,team);
  const {getSpeciesInfo,loaded} = useSpeciesData();
  const {findMove,porCodigo,loaded:listo} = useMoveTypes();
  const {idEspecie} = useGuideSprites();
  if (!loaded || !listo || cargando) return <p>Cargando datos del combate…</p>;
  const mts = new Map<string,string>();
  for(const zona of partida.zones) for(const mt of zona.mts) {
    if(!checked.has(mt.id)) continue;
    const m=findMove(mt.movimiento);
    if(m) mts.set(m.internalName,mt.numero);
  }
  if (!rivales.length) return <EstadoVacio titulo="Faltan datos del rival"/>;
  const bajas=new Set(partida.nuzlocke.activo ? partida.nuzlocke.registro.flatMap(([,estado,n])=>
    estado==="perdido" && n ? [especieEquipo(n)] : []) : []);
  const omitidos:string[]=[];
  const candidatos = fichas.flatMap(f=>{
    // Un titular importado del Builder puede no tener localidad de captura.
    if (!f.zona && bajas.has(especieEquipo(f.nombre))) return [];
    const info = getSpeciesInfo(f.nombre) ?? getSpeciesInfo(f.nombre.replace(/ Z$/, ""));
    const base = f.puesto!==undefined ? team[f.puesto] : reservaDe(f,reservas) ?? {
      ...EMPTY_SLOT(), name:f.nombre, types:info?.types ?? [], stats:info?.stats,
      abilities:info?.habilidad ? [info.habilidad] : [],
    };
    const slot = battleSlot(ficha({...base,types:tipos(base).length?base.types:info?.types ?? [],stats:base.stats ?? info?.stats}), effects);
    if (!tipos(slot).length || !slot.stats) {omitidos.push(f.nombre);return [];}
    const id = / Galar$/i.test(f.nombre) ? undefined : idEspecie(f.nombre);
    const registro = id && datos?.[id];
    const opciones = registro && !slot.isFake
      ? disponibles(registro,nivel,mts,porCodigo,slot.moves) : [];
    const mon:Combatiente = {
      ...condiciones["a"+f.puesto+slot.name], clima, terreno, evoluciones:evoluciones(slot.name),
      nombre:slot.name,tipos:tipos(slot),stats:slot.stats,nivel,habilidad:habilidadActiva(slot) ?? "",
      objeto:slot.heldItem ?? "", ...clasificar(slot.moves)
    };
    const {elegidos,retirados,cruces}=preparar(mon,rivales,opciones,inverso,entrada,clasificar);
    const p=perfilSimulado(slot,cruces,rivales,inverso);
    return [{f,slot,p,cruces,sugerencias:elegidos,retirados}];
  });
  if (!candidatos.length) return <EstadoVacio titulo="Sin Pokémon disponibles" detalle="Registra tus capturas para recibir una propuesta."/>;
  const inicial=optimizar(candidatos.map(c=>c.p),[]);
  const clave=JSON.stringify([inicial,rivales.map(r=>r.nombre),candidatos.map(c=>[c.f,c.p.calidad,c.p.duelos])]);
  return <EquipoAjustable key={clave} candidatos={candidatos} rivales={rivales} inicial={inicial}
    nivel={nivel} cantidadMT={mts.size} omitidos={omitidos} error={!!error}/>;
}

function EquipoAjustable({candidatos,rivales,inicial,nivel,cantidadMT,omitidos,error}:{
  candidatos:Candidato[]; rivales:Combatiente[]; inicial:number[]; nivel:number;
  cantidadMT:number; omitidos:string[]; error:boolean;
}){
  const {getSpriteUrl}=useGuideSprites();
  const [cambios,guardar]=useState<Refuerzo[]>([]);
  const elegidos=cambios.at(-1)?.equipo ?? inicial;
  const titulares=candidatos.filter(c=>c.f.puesto!==undefined).length;
  const seleccion=elegidos.map(i=>candidatos[i]);
  return <section aria-label="Equipo recomendado">
    <div className="mb-2 flex flex-wrap gap-2 text-xs text-sky-200">
      <span className="rounded-lg bg-sky-950 px-2 py-1">Evaluados · {titulares} titulares y {candidatos.length-titulares} suplentes</span>
      <span className="rounded-lg bg-sky-950 px-2 py-1">Hasta Nv. {nivel}</span>
      <span className="rounded-lg bg-sky-950 px-2 py-1">{cantidadMT} MT identificadas</span>
    </div>
    {!!omitidos.length && <p className="mb-2 text-xs text-amber-200">Sin datos suficientes · {omitidos.join(", ")}</p>}
    {error && <EstadoVacio titulo="No se pudieron consultar los movimientos por nivel y MT"/>}
    {!!cambios.length && <div className="mb-2 flex flex-wrap items-center justify-between gap-1 rounded-xl bg-sky-950 px-2 text-xs text-sky-100">
      <span>Refuerzos · {cambios.map(c=>rivales[c.rival].nombre).join(", ")}</span>
      <button className="min-h-11 px-1 font-bold text-cyan-200" onClick={()=>guardar(cambios.slice(0,-1))}>Deshacer cambio</button>
    </div>}
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {elegidos.map(i=>{
        const {f,slot,p,sugerencias,retirados} = candidatos[i];
        const favorables = rivales.filter((_,j)=>p.duelos[0][j]);
        const mejor=p.cruces.reduce((a,b)=>a.puntos>=b.puntos?a:b);
        const j=p.cruces.indexOf(mejor);
        return <li key={i} className="flex min-w-0 flex-col items-center rounded-xl border border-slate-700 bg-slate-950/80 p-2 text-center">
          <Miniatura nombre={f.nombre} url={slot.sprite || getSpriteUrl(f.nombre)}/>
          <strong className="mt-1 max-w-full break-words text-white">{f.nombre}</strong>
          <span className={f.puesto===undefined?"text-xs text-amber-300":"text-xs text-sky-300"}>
            {f.puesto===undefined?"Banquillo":`Titular · ${f.puesto+1}`}
          </span>
          {cambios.filter(c=>c.entra===i).map(c=><strong key={c.rival} className="mt-1 rounded-lg bg-cyan-950 p-1 text-xs text-cyan-200">Refuerzo contra {rivales[c.rival].nombre}</strong>)}
          <span className="mt-1 text-xs text-slate-300">{favorables.length ? "Contra "+favorables.map(o=>o.nombre).join(", ") : mejor.aguanta && mejor.amenaza ? "Aguanta "+mejor.amenaza.nombre : mejor.puntos ? "Mejor cruce · "+rivales[j].nombre : "Sin ventaja clara"}</span>
          {sugerencias.map(({movimiento:m,origen})=><span key={m.name} style={{borderLeftColor:TYPE_COLORS[m.type || ""]}}
            className="mt-1 w-full break-words rounded-md border-l-4 bg-slate-800 px-1 py-1 text-xs">
            {m.name} <span className="block text-cyan-200">{origen}</span>
          </span>)}
          {!!retirados.length && <span className="mt-1 text-xs text-amber-200">En lugar de {retirados.join(", ")}</span>}
        </li>;
      })}
    </ul>
    {seleccion.some(c=>c.sugerencias.length>0) && <p className="mt-2 text-xs text-sky-200">El plan supone que enseñas los ataques sugeridos. Tu equipo sigue intacto.</p>}
    <PlanPorRival rivales={rivales} candidatos={candidatos} elegidos={elegidos} cambios={cambios} aplicar={c=>guardar([...cambios,c])}/>
    {elegidos.some(i=>candidatos[i].p.estimado) && <p className="mt-2 text-xs text-slate-300">Sin ataques de daño conocidos, solo se valora la defensa.</p>}
  </section>;
}
