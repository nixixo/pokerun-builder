import { TYPE_ES_TO_API } from "../shared/tipos";
import { useState } from "react";
import type { Slot } from "../team-builder/types";
import { EMPTY_SLOT } from "../team-builder/hooks/useTeamStorage";
import { codecTexto,usePreferenciaLocal } from "../shared/preferenciaLocal";
import { useZonesData } from "./useZonesData";
import { useZoneProgress } from "./useZoneProgress";
import { useSpeciesData } from "./useSpeciesData";
import { useMoveTypes } from "./useMoveTypes";
import { equipoSegunInicial,useStarterChoice } from "./useStarterChoice";
import { reglasDeCombate } from "./reglasCombate";
import { ajustarF3 } from "./regenteF3";
import { balance,optimizar,perfil } from "./planEquipo";
import type { Ficha } from "./EquipoGuia";
import type { useCapturasNuzlocke } from "./capturasNuzlocke";
import type { Lugar } from "./lugares";
import { ALL_TYPES,type PokeType } from "./typeChart";

const control="min-h-11 w-full rounded-lg bg-slate-800 p-2";
const dificultad=codecTexto(["0","1","2"] as const);
export function Planificador({team,fichas,reserva,aplicar,ocupado,progreso,lugares}:{
  team:Slot[]; fichas:Ficha[]; reserva:(f:Ficha)=>Slot|null;
  aplicar:(c:{puesto:number;f:Ficha}[])=>void; ocupado:boolean;
  progreso:ReturnType<typeof useCapturasNuzlocke>; lugares:Lugar[];
}){
  const {zones,loading,error}=useZonesData();
  const {visited}=useZoneProgress();
  const {inicial}=useStarterChoice();
  const [nivel]=usePreferenciaLocal("guia:f3:v1","0",dificultad);
  const {getSpeciesInfo,loaded}=useSpeciesData();
  const {findMove,loaded:listo}=useMoveTypes();
  const [cantidad,num]=useState(3);
  const [origen,filtrar]=useState("banco");
  const [posicion,elegir]=useState(-1);
  const [fijos,fijar]=useState<string[]>([]);
  const [opcion,comparar]=useState("");
  if(error) return <p>{error}</p>;
  if(loading || !loaded || !listo) return <p>Cargando datos de combate…</p>;
  const ultima=[...visited].reverse().find(id=>zones.some(z=>z.id===id));
  const corte=zones.findIndex(z=>z.id===ultima);
  const rivales=ajustarF3(zones,nivel).slice(Math.max(0,corte)).flatMap(z=>z.entrenadores.filter(t=>t.tipo==="importante")).slice(0,cantidad);
  const combates=rivales.map(t=>equipoSegunInicial(t.equipo,inicial).flatMap(r=>{
    const info=getSpeciesInfo(r.especie,r);
    if(!info?.types.length) return [];
    const ataques=r.movimientos.flatMap(n=>{
      const m=findMove(n);
      return m && m.categoryEn!=="Status" && ALL_TYPES.includes(m.typeApi as PokeType)?[m.typeApi as PokeType]:[];
    });
    return [{tipos:info.types,ataques:ataques.length?ataques:info.types,inverso:reglasDeCombate(t).inverso,habilidad:r.habilidad||"",objeto:r.objeto||""}];
  }));
  const perfiles=team.map(s=>perfil(s,combates));
  const activos=team.flatMap((s,i)=>s.name?[i]:[]);
  const libre=team.findIndex(s=>!s.name);
  const puesto=posicion<0?Math.max(0,libre):posicion;
  const actual=balance(activos.map(i=>perfiles[i]));
  const resto=activos.filter(i=>i!==puesto).map(i=>perfiles[i]);
  const banco=fichas.flatMap((f,i)=>{
    if(f.puesto!==undefined) return [];
    const datos=reserva(f) ?? {...EMPTY_SLOT(),name:f.nombre,types:(getSpeciesInfo(f.nombre) ?? getSpeciesInfo(f.nombre.replace(/ Z$/, "")))?.types ?? []};
    return datos.types.length?[{f,id:"b"+i,p:perfil(datos,combates),zona:lugares.find(l=>l.clave===f.zona)?.nombre}]:[];
  });
  const usadas=new Set(lugares.filter(l=>progreso.activo && progreso.estados.has(l.clave)).flatMap(l=>l.entradas));
  const vistos=new Set(fichas.map(f=>f.nombre));
  const posibles=origen==="banco"?banco:zones.flatMap((z,i)=>{
    if(usadas.has(i) || (origen==="hasta" && i>corte) || (origen==="tras" && (i<=corte || i>corte+5))) return [];
    return z.pokemon_salvajes.flatMap(w=>{
      const info=getSpeciesInfo(w.nombre,w);
      if(!info || vistos.has(w.nombre)) return [];
      vistos.add(w.nombre);
      return [{f:{nombre:w.nombre},id:"z"+i+w.nombre,zona:z.zona,p:perfil({...EMPTY_SLOT(),types:info.types},combates)}];
    });
  });
  const orden=posibles.map(c=>({...c,b:balance([...resto,c.p])})).sort((a,b)=>b.b.puntos-a.b.puntos);
  const mejor=orden.find(c=>c.id===opcion) ?? orden[0];
  function diferencias(gana:boolean){
    return ALL_TYPES.filter((_,i)=>{
      const a=perfiles[puesto].recibe[i],b=mejor.p.recibe[i];
      return gana ? b<a : b>a;
    }).map(t=>Object.keys(TYPE_ES_TO_API).find(n=>TYPE_ES_TO_API[n]===t)).join(", ") || "Sin cambios";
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
  return <div className="my-3 grid min-w-0 gap-3 text-sm">
    <p className="text-sky-200">{progreso.activo?"Nuzlocke · solo capturas vivas y localidades libres":"Partida normal"} · {zones[corte]?.zona ?? "Sin visitas registradas"}</p>
    <label>Combates desde la última visita
      <select className={control} value={cantidad} onChange={e=>num(+e.target.value)}>{[3,4,5].map(n=><option key={n}>{n}</option>)}</select>
    </label>
    {!inicial && rivales.some(r=>r.equipo.some(m=>m.condicion)) && <p>Selecciona tu inicial en la guía para excluir las variantes rivales que no te corresponden.</p>}
    <p className="text-xs text-slate-300">Una respuesta requiere ventaja ofensiva sin debilidad a los ataques conocidos. Sin ataques se estiman los tipos propios (*). Se suponen objetos intactos. No estima KO ni velocidad.</p>
    <div className="grid gap-2 sm:grid-cols-2">
      {rivales.map((r,i)=><div key={i} className="rounded-lg bg-slate-900 p-3"><strong>{r.nombre} · {actual.respuestas[i]??0}/{combates[i].length}</strong>
        <p className="text-xs text-sky-200">{activos.map(j=>team[j].name+(perfiles[j].estimado?"*":"")+" "+perfiles[j].duelos[i].filter(Boolean).length).join(" · ") || "Equipo vacío"}</p></div>)}
    </div>
    <h3 className="font-semibold">Comparar un reemplazo</h3>
    <div className="grid gap-2 sm:grid-cols-2">
      <select aria-label="Puesto a comparar" className={control} value={puesto} onChange={e=>elegir(+e.target.value)}>{team.map((s,i)=><option key={i} value={i}>{i+1} · {s.name||"Libre"}</option>)}</select>
      <select aria-label="Origen de recomendaciones" className={control} value={origen} onChange={e=>{filtrar(e.target.value);comparar("");}}>
        <option value="banco">Mi banquillo</option><option value="hasta">Hasta la última visita</option><option value="tras">Próximas cinco zonas</option><option value="todo">Toda la guía</option>
      </select>
    </div>
    {mejor ? <>
      <select className={control} aria-label="Candidato" value={mejor.id} onChange={e=>comparar(e.target.value)}>{orden.map(c=><option key={c.id} value={c.id}>{c.f.nombre} {c.p.estimado?"*":""} · {c.zona || "Banquillo"}</option>)}</select>
      <p>De mejor a peor ajuste según cobertura, resistencias, debilidades repetidas y respuestas. {origen!=="banco" && "Encuentros salvajes posibles. Comprueba requisitos en la guía."}</p>
      <div className="grid grid-cols-2 gap-2">{([["Debilidades repetidas","riesgos"],["Tipos resistidos o inmunes","defensas"],["Cobertura ofensiva","cobertura"],["Respuestas","total"]] as const).map(([titulo,k])=>{
        const d=(mejor.b[k]-actual[k])*(k==="riesgos"?-1:1);
        return <div key={k} className="rounded-lg bg-slate-900 p-2">{titulo}<strong className={"block "+(d>0?"text-emerald-300":d<0?"text-rose-300":"")}>{actual[k]} → {mejor.b[k]}</strong></div>;
      })}</div>
      <div className="rounded-lg border border-slate-700 p-3">
        <p className="text-emerald-200">Recibe menos daño de · {diferencias(true)}</p>
        <p className="text-rose-200">Recibe más daño de · {diferencias(false)}</p>
      </div>
      {origen==="banco" && <button className={control} disabled={ocupado} onClick={()=>aplicar([{puesto,f:mejor.f}])}>Aplicar cambio · {mejor.f.nombre}</button>}
    </> : <p>Sin candidatos para este filtro.</p>}
    <h3 className="font-semibold">Optimizar con mis capturas</h3>
    <p>Marca los favoritos que quieras mantener. La propuesta añade el mejor complemento en cada paso.</p>
    <div className="flex flex-wrap gap-2">{elegibles.map(i=><button key={i} aria-pressed={fijos.includes(clave(i))} className="min-h-11 rounded-lg bg-slate-800 px-3 aria-pressed:bg-sky-700"
      onClick={()=>fijar(fijos.includes(clave(i))?fijos.filter(k=>k!==clave(i)):[...fijos,clave(i)])}>{fijos.includes(clave(i))?"★":"☆"} {team[i].name}</button>)}</div>
    {revisar && <p className="text-amber-200">Hay integrantes sin captura activa. Revisa su registro en la guía antes de aplicar el equipo.</p>}
    <p className="rounded-lg bg-emerald-950 p-3">Propuesta · {seleccion.map(j=>j<elegibles.length?team[elegibles[j]].name:banco[j-elegibles.length].f.nombre).join(" · ") || "Sin capturas"}<br/>Respuestas totales {actual.total} → {propuesta.total}</p>
    {cambios.length>0 && !revisar && <button disabled={ocupado} className="min-h-11 rounded-lg bg-emerald-800 px-3" onClick={()=>aplicar(cambios)}>Aplicar propuesta</button>}
  </div>;
}
