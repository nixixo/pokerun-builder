import type { Partida } from "./usePartidaZ";
import { ArrowRight, MapPin, Star, Swords } from "lucide-react";
import { Comparacion, Miniatura, ProximoRival } from "./PlanVisual";
import { usePokemonZSprites } from "./usePokemonZSprites";
import { TypeBadge } from "./TipoCombate";
import { useState } from "react";
import type { Slot } from "../team-builder/types";
import { EMPTY_SLOT } from "../team-builder/hooks/useTeamStorage";
import { useSpeciesData } from "./useSpeciesData";
import { useMoveTypes } from "./useMoveTypes";
import { equipoSegunInicial,useStarterChoice } from "./useStarterChoice";
import { reglasDeCombate } from "./reglasCombate";
import { balance,optimizar,perfil } from "./planEquipo";
import type { Ficha, Cambio } from "./banquillo";
import { ALL_TYPES,type PokeType } from "@/components/shared/combate/typeChart";

const boton="min-h-11 rounded-xl border border-slate-700 bg-slate-900 px-3 font-semibold text-slate-300 hover:border-sky-500 aria-pressed:border-sky-400 aria-pressed:bg-sky-950 aria-pressed:text-sky-100";
const accion="min-h-11 rounded-xl bg-emerald-400 px-4 font-bold text-emerald-950 hover:bg-emerald-300 disabled:opacity-50";
export function Planificador({team,fichas,reserva,aplicar,ocupado,partida}:{
  team:Slot[]; fichas:Ficha[]; reserva:(f:Ficha)=>Slot|null;
  aplicar:(c:Cambio[])=>void; ocupado:boolean;
  partida: Partida;
}){
  const { zones, loading, error, ultima: corte, nuzlocke: progreso, localidades: lugares } = partida;
  const inicio = Math.max(0, corte);
  const { inicial } = useStarterChoice();
  const {getSpeciesInfo,loaded}=useSpeciesData();
  const {findMove,loaded:listo}=useMoveTypes();
  const {getSpriteUrl}=usePokemonZSprites();
  const [optimiza,modo]=useState(false);
  const [cantidad,num]=useState(3);
  const [origen,filtrar]=useState("banco");
  const [posicion,elegir]=useState(-1);
  const [fijos,fijar]=useState<string[]>([]);
  const [opcion,comparar]=useState("");
  if(error) return <p>{error}</p>;
  if(loading || !loaded || !listo) return <p>Cargando datos de combate…</p>;
  const rivales=zones.slice(inicio).flatMap(z=>z.entrenadores.filter(t=>t.tipo==="importante").map(t=>({...t,zona:z.zona}))).slice(0,cantidad);
  const combates=rivales.map(t=>equipoSegunInicial(t.equipo,inicial).flatMap(r=>{
    const info=getSpeciesInfo(r.especie,r);
    if(!info?.types.length) return [];
    const ataques=r.movimientos.flatMap(n=>{
      const m=findMove(n);
      return m && m.categoryEn!=="Status" && ALL_TYPES.includes(m.typeApi as PokeType)?[m.typeApi as PokeType]:[];
    });
    return [{nombre:r.especie,tipos:info.types,ataques:ataques.length?ataques:info.types,inverso:reglasDeCombate(t).inverso,habilidad:r.habilidad||info.habilidad||"",objeto:r.objeto||""}];
  }));
  const perfiles=team.map(s=>perfil(s,combates));
  const activos=team.flatMap((s,i)=>s.name?[i]:[]);
  const libre=team.findIndex(s=>!s.name);
  const puesto=posicion<0?Math.max(0,libre):posicion;
  const actual=balance(activos.map(i=>perfiles[i]));
  const resto=activos.filter(i=>i!==puesto).map(i=>perfiles[i]);
  const banco=fichas.flatMap((f,i)=>{
    if(f.puesto!==undefined) return [];
    const info = getSpeciesInfo(f.nombre) ?? getSpeciesInfo(f.nombre.replace(/ Z$/, ""));
    const datos=reserva(f) ?? {...EMPTY_SLOT(),name:f.nombre,types:info?.types ?? [], abilities:info?.habilidad ? [info.habilidad] : []};
    return datos.types.length?[{f,id:"b"+i,p:perfil(datos,combates),zona:lugares.find(l=>l.clave===f.zona)?.nombre}]:[];
  });
  const usadas=new Set(lugares.filter(l=>progreso.activo && progreso.estados.has(l.clave)).flatMap(l=>l.entradas));
  const vistos=new Set(fichas.map(f=>f.nombre));
  const posibles=origen==="banco"?banco:zones.flatMap((z,i)=>{
    if(usadas.has(i) || (origen==="hasta" && i>inicio) || (origen==="tras" && (i<=inicio || i>inicio+5))) return [];
    return z.pokemon_salvajes.flatMap(w=>{
      const info=getSpeciesInfo(w.nombre,w);
      if(!info || vistos.has(w.nombre)) return [];
      vistos.add(w.nombre);
      return [{f:{nombre:w.nombre},id:"z"+i+w.nombre,zona:z.zona,p:perfil({...EMPTY_SLOT(),types:info.types, abilities:info.habilidad ? [info.habilidad] : []},combates)}];
    });
  });
  const orden=posibles.map(c=>({...c,b:balance([...resto,c.p])})).sort((a,b)=>b.b.puntos-a.b.puntos);
  const mejor=orden.find(c=>c.id===opcion) ?? orden[0];
  function diferencias(gana:boolean){
    return ALL_TYPES.filter((_,i)=>{
      const a=perfiles[puesto].recibe[i],b=mejor.p.recibe[i];
      return gana ? b<a : b>a;
    });
  }
  const elegibles=activos.filter(i=>!progreso.activo || fichas.some(f=>f.puesto===i && f.zona));
  const clave=(i:number)=>i+"-"+team[i].name;
  const grupo=[...elegibles.map(i=>perfiles[i]),...banco.map(c=>c.p)];
  const sugerida=optimizar(grupo,elegibles.flatMap((i,j)=>fijos.includes(clave(i))?[j]:[]));
  const seleccion=elegibles.length===6 && balance(sugerida.map(i=>grupo[i])).puntos<=actual.puntos
    ? elegibles.map((_,i)=>i) : sugerida;
  const salen=team.flatMap((_,i)=>seleccion.some(j=>elegibles[j]===i)?[]:[i]);
  const cambios=seleccion.filter(j=>j>=elegibles.length).map((j,k)=>({puesto:salen[k],f:banco[j-elegibles.length].f}));
  const propuesta=balance(seleccion.map(i=>grupo[i]));
  const revisar=activos.length!==elegibles.length;
  const ficha = (nombre:string) => <Miniatura nombre={nombre} url={nombre ? getSpriteUrl(nombre) : null}/>;
  return <div className="my-3 grid min-w-0 grid-cols-1 gap-3 text-sm">
    <div className="rounded-2xl border border-sky-900/60 bg-gradient-to-br from-sky-950/60 to-slate-950 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-bold"><Swords className="size-5 text-sky-300"/>Próximos combates</h3>
        <div className="flex gap-1" role="group" aria-label="Número de combates">
          {[1,2,3,4,5].map(n=><button key={n} className={boton+" min-w-11"} aria-label={n===1?"1 combate":n+" combates"} aria-pressed={n===cantidad} onClick={()=>num(n)}>{n}</button>)}
        </div>
      </div>
      <p className="my-2 flex items-center gap-1.5 text-xs text-sky-200"><MapPin className="size-4"/>
        {progreso.activo?"Nuzlocke":"Partida normal"} · {zones[inicio]?.zona}
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] items-start gap-2">
        {rivales.map((r,i)=><ProximoRival key={r.nombre+i} nombre={r.nombre} zona={r.zona} sprite={r.esBoss && r.equipo[0] ? getSpriteUrl(r.equipo[0].especie,r.equipo[0].spriteBase) : null} cubiertos={actual.respuestas[i]??0} total={combates[i].length}>
          {combates[i].map((rival,k)=>{
            const opciones=activos.filter(j=>perfiles[j].duelos[i][k]);
            return <div key={k} className="flex flex-wrap items-center justify-between gap-1 py-2 text-xs">
              <strong>{rival.nombre}</strong>
              {opciones.length ? <span className="text-emerald-300">{opciones.map(j=>team[j].name).join(", ")}</span> : <span className="text-amber-300">Sin ventaja</span>}
            </div>;
          })}
        </ProximoRival>)}
      </div>
      {!rivales.length && <p>No quedan combates en este tramo.</p>}
      {!inicial && rivales.some(r=>r.equipo.some(m=>m.condicion)) && <p className="mt-2 text-amber-200">Elige tu inicial en la guía para ajustar los rivales.</p>}
      <details className="mt-2 text-xs text-slate-300">
        <summary className="cursor-pointer py-2">¿Cómo se calcula la ventaja?</summary>
        Se cuenta cada rival al que puedes golpear con ventaja sin ser débil a sus ataques. Si faltan movimientos, se usan los tipos del Pokémon. Se asumen objetos intactos y se omiten velocidad y KO.
      </details>
    </div>
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-900 p-1">
      <button className={boton} aria-pressed={!optimiza} onClick={()=>modo(false)}>Comparar cambio</button>
      <button className={boton} aria-pressed={optimiza} onClick={()=>modo(true)}>Optimizar equipo</button>
    </div>
    {optimiza ? <>
      {elegibles.length>0 && <h3 className="font-semibold">¿A quién quieres mantener?</h3>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {elegibles.map(i=>{
          const fijo=fijos.includes(clave(i));
          return <button key={i} aria-pressed={fijo} className={boton+" flex flex-col items-center gap-1 py-2"}
            onClick={()=>fijar(fijo?fijos.filter(k=>k!==clave(i)):[...fijos,clave(i)])}>
            {ficha(team[i].name)}
            <span className="flex items-center gap-1"><Star aria-hidden="true" className={"size-4 "+(fijo?"fill-amber-300 text-amber-300":"")}/>{team[i].name}</span>
          </button>;
        })}
      </div>
      {revisar && <p className="text-amber-200">Revisa en la guía los Pokémon sin captura activa.</p>}
      <section aria-label="Equipo propuesto" className="rounded-xl border border-emerald-800 bg-emerald-950/30 p-3">
        <h3 className="font-bold text-emerald-200">Equipo propuesto</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {seleccion.map(j=>{
            const entra=j>=elegibles.length;
            const nombre=entra?banco[j-elegibles.length].f.nombre:team[elegibles[j]].name;
            return <div key={j} className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-950/60 p-2">
              {ficha(nombre)}<span>{nombre}{entra && <small className="block text-emerald-300">Entra</small>}</span>
            </div>;
          })}
          {!seleccion.length && <span>Registra una captura en la guía.</span>}
        </div>
      </section>
      {!!seleccion.length && <Comparacion antes={actual} despues={propuesta}/>}
      {cambios.length>0 && !revisar && <button disabled={ocupado} className={accion} onClick={()=>aplicar(cambios)}>Aplicar propuesta</button>}
    </> : <>
      <h3 className="font-semibold">Elige un puesto</h3>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="Puesto a comparar">
        {team.map((s,i)=><button key={i} className={boton+" flex min-w-0 flex-col items-center gap-1 !px-1 py-2 text-xs"}
          aria-pressed={puesto===i} aria-label={`Puesto ${i+1} · ${s.name||"Libre"}`} onClick={()=>elegir(i)}>
          {ficha(s.name)}<span className="max-w-full truncate">{s.name||`Puesto ${i+1}`}</span>
        </button>)}
      </div>
      <div role="group" aria-label="Origen de recomendaciones" className="grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-4">
        {[["banco","Mi banquillo"],["hasta","Hasta aquí"],["tras","5 zonas siguientes"],["todo","Toda la guía"]].map(([id,label])=>
          <button key={id} className={boton} aria-pressed={origen===id} onClick={()=>{filtrar(id);comparar("");}}>{label}</button>)}
      </div>
      {mejor ? <>
        <div className="grid gap-2 rounded-xl border border-sky-800/70 bg-slate-900/60 p-3">
          {orden.length>3 && <div className="flex items-center justify-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col items-center gap-1">{ficha(team[puesto].name)}<span>{team[puesto].name||"Libre"}</span></div>
            <ArrowRight className="shrink-0 text-sky-400"/>
            <div className="flex min-w-0 flex-1 flex-col items-center gap-1">{ficha(mejor.f.nombre)}<strong className="text-emerald-300">{mejor.f.nombre}</strong></div>
          </div>}
          {orden.length<=3 && <h4 className="text-sm font-medium text-sky-200">{team[puesto].name ? `Reemplazar a ${team[puesto].name} por` : `Añadir al puesto ${puesto+1}`}</h4>}
          {orden.length<=3 ? <div role="group" aria-label="Candidato" className="flex flex-wrap justify-center gap-2">
            {orden.map(c=><button key={c.id} aria-pressed={mejor.id===c.id} onClick={()=>comparar(c.id)}
              className={boton+" flex min-w-0 flex-1 flex-col items-center py-2"}>
              {ficha(c.f.nombre)}{c.f.nombre}{c.zona && <small className="font-normal">{c.zona}</small>}
            </button>)}
          </div> : <select className="min-h-11 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-2 text-slate-100" aria-label="Candidato" value={mejor.id} onChange={e=>comparar(e.target.value)}>
            {orden.map(c=><option key={c.id} value={c.id}>{c.f.nombre} · {c.zona || "Banquillo"}</option>)}
          </select>}
        </div>
        <Comparacion antes={actual} despues={mejor.b}/>
        <div className="grid gap-2 sm:grid-cols-2">
          {[true,false].map(gana=>{
            const tipos=diferencias(gana);
            return tipos.length>0 && <div key={String(gana)} className="rounded-xl bg-slate-900 p-3">
              <strong className={gana?"text-emerald-300":"text-rose-300"}>{gana?"Menos daño de":"Más daño de"}</strong>
              <div className="mt-2 flex flex-wrap gap-1">{tipos.map(t=><TypeBadge key={t} type={t}/>)}</div>
            </div>;
          })}
        </div>
        {origen==="banco" && <button className={accion} disabled={ocupado} onClick={()=>aplicar([{puesto,f:mejor.f}])}>Aplicar cambio · {mejor.f.nombre}</button>}
      </> : <p className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-slate-300">{origen==="banco"?"Banquillo vacío. Busca una captura en las zonas.":"Sin capturas disponibles."}</p>}
    </>}
  </div>;
}
