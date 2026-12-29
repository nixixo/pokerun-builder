import { MovimientosZ } from "./MovimientosZ";
import { Planificador } from "./Planificador";
import type { Slot } from "../team-builder/types";
import { isValidSlot } from "../team-builder/utils/validation";
import { codecJson,usePreferenciaLocal } from "../shared/preferenciaLocal";
import { EquipoCombate } from "@/components/shared/EquipoCombate";
import { habilidadActiva } from "@/components/shared/equipamiento";
import { useState } from "react";
import { Z_FORM_SPECIES } from "@/components/team-builder/utils/pokemonDefinitions";
import { claveEspecie } from "@/components/shared/normalizar";
import { EMPTY_SLOT, useTeamStorage } from "@/components/team-builder/hooks/useTeamStorage";
import type { useCapturasNuzlocke } from "./capturasNuzlocke";
import type { Lugar } from "./lugares";
import { datosParaGuia } from "./capturarParaBuilder";
import { useEvolutions } from "./useEvolutions";

const vacio:Record<string,Slot>={};
const codec=codecJson<Record<string,Slot>>(v=>v && typeof v==="object" ?
  Object.fromEntries(Object.entries(v).filter(([,s])=>isValidSlot(s))) : null);

function especieEquipo(nombre: string) {
  const base = nombre.replace(/ Z$/, "");
  return claveEspecie(Z_FORM_SPECIES.has(base.toLowerCase()) ? base : nombre);
}

export type Ficha = { nombre: string; zona?: string; indice?: number; puesto?: number };

export function EquipoGuia({ historial, guardar, progreso, lugares, builder=false }: {
  builder?:boolean;
  historial: string[];
  guardar: (fn: (prev: string[]) => string[]) => void;
  progreso: ReturnType<typeof useCapturasNuzlocke>;
  lugares: Lugar[];
}) {
  const { team, setTeam } = useTeamStorage("pokemon-z");
  const { pasosDesde } = useEvolutions();
  const [ocupado, bloquear] = useState(false);
  const [error, avisar] = useState("");
  const fichas: Ficha[] = progreso.activo
    ? progreso.registro.flatMap(([zona, estado, nombre]) => estado === "capturado" && nombre ? [{ zona, nombre }] : [])
    : historial.map((nombre, indice) => ({ nombre, indice }));
  const [reservas,guardarReservas]=usePreferenciaLocal("guia:reservas:v1",vacio,codec);
  const [destino,elegir]=useState(-1);
  const hueco=team.findIndex(s=>!s.name);
  const puesto=destino<0 ? (hueco<0 ? 0 : hueco) : destino;
  function clave(f:Ficha){
    return f.zona ? "z:"+f.zona : "n:"+f.indice;
  }
  function reserva(f:Ficha){
    const slot=reservas[clave(f)];
    return slot && especieEquipo(slot.name)===especieEquipo(f.nombre) ? slot : null;
  }
  // Las capturas antiguas solo tienen especie. Vincular cada puesto una sola vez.
  team.forEach(({ name }, puesto) => {
    if (!name.trim()) return;
    const candidatas = fichas.filter(f => f.puesto === undefined && especieEquipo(f.nombre) === especieEquipo(name));
    const captura = candidatas.find(f=>!reserva(f)) ?? candidatas[0];
    if (captura) captura.puesto = puesto;
    else fichas.push({ nombre: name, puesto });
  });
  async function aplicar(cambios:{f:Ficha;puesto:number}[]){
    if(ocupado || !cambios.length) return;
    bloquear(true); avisar("");
    try{
      const entradas=await Promise.all(cambios.map(async ({f})=>reserva(f) ?? {...EMPTY_SLOT(),...await datosParaGuia({nombre:f.nombre})}));
      const copia={...reservas}, altas:string[]=[];
      const nuevo=[...team];
      cambios.forEach(({f,puesto:i},j)=>{
        const anterior=fichas.find(a=>a.puesto===i);
        if(anterior){
          if(anterior.zona || anterior.indice!==undefined) copia[clave(anterior)]=team[i];
          else if(!progreso.activo){
            copia["n:"+(historial.length+altas.length)]=team[i];
            altas.push(team[i].name);
          } else throw new Error("Ese puesto no tiene captura registrada. Regístrala en la guía antes de intercambiar.");
        }
        nuevo[i]=entradas[j];
        delete copia[clave(f)];
      });
      setTeam(prev=>{
        if(JSON.stringify(prev)!==JSON.stringify(team)) throw new Error("El equipo cambió. Vuelve a intentarlo.");
        return nuevo;
      });
      guardarReservas(copia);
      if(altas.length) guardar(prev=>[...prev,...altas]);
      elegir(-1);
    }catch(e){avisar(e instanceof Error?e.message:"No se pudo cambiar el equipo.");}
    finally{bloquear(false);}
  }
  if (!fichas.length && !builder) return null;

  async function cambiar({ nombre, zona, indice, puesto }: Ficha, destino?: string) {
    if (ocupado) return;
    if (!destino && !window.confirm(`¿Descartar a ${nombre}?${puesto !== undefined ? " Saldrá del equipo de Pokémon Z." : ""}${zona ? " La localidad quedará como perdida." : ""}`)) return;
    bloquear(true);
    avisar("");
    try {
      const datos = destino ? await datosParaGuia({ nombre: destino }) : null;
      if (puesto !== undefined) {
        setTeam(actual => {
          if (JSON.stringify(actual[puesto]) !== JSON.stringify(team[puesto])) throw new Error();
          return actual.map((slot, i) => i !== puesto ? slot : datos
            ? { ...slot, ...datos, activeAbility: habilidadActiva({ ...slot, ...datos }), spriteTransform: null }
            : EMPTY_SLOT());
        });
      }
      const f={nombre,zona,indice,puesto};
      const banco={...reservas};
      const antes=reserva(f);
      delete banco[clave(f)];
      if(datos && antes) banco[clave(f)]={...antes,...datos,activeAbility:habilidadActiva({...antes,...datos}),spriteTransform:null};
      if(!datos && indice!==undefined){
        for(let i=indice+1;i<historial.length;i++){
          if(banco["n:"+i]) banco["n:"+(i-1)]=banco["n:"+i];
          delete banco["n:"+i];
        }
      }
      guardarReservas(banco);
      if (zona) progreso.registrar(zona, datos ? "capturado" : "perdido", datos?.name ?? nombre);
      if (indice !== undefined) guardar(prev => prev.flatMap((n, i) =>
        i !== indice || n !== nombre ? [n] : datos ? [datos.name ?? destino ?? nombre] : []));
    } catch {
      avisar("No se pudo aplicar el cambio. Revisa el equipo y la descarga del catálogo.");
    } finally {
      bloquear(false);
    }
  }

  return <>
  {builder && <Planificador {...{team,fichas,reserva,aplicar,ocupado,progreso,lugares}}/>}
  {error && <p role="alert" className="my-2 text-rose-300">{error}</p>}
  <details open={builder || undefined} className="mb-3 rounded-xl border border-slate-700 bg-slate-900 p-3 text-slate-100">
    <summary className="cursor-pointer py-2 font-semibold">Mi equipo y banquillo · {fichas.length}</summary>
    <p className="my-2 text-xs text-slate-300">Los cambios en puestos se aplican al Builder de Pokémon Z. Si hay especies repetidas, comprueba el puesto y la localidad antes de editar.</p>

    {fichas.some(f=>f.puesto===undefined) && <label className="block py-2">Destino del intercambio
      <select className="block w-full min-h-11 rounded bg-slate-800 p-2" value={puesto} onChange={e=>elegir(+e.target.value)}>
        {team.map((s,i)=><option key={i} value={i}>{i+1} · {s.name || "Libre"}</option>)}
      </select></label>}
    <ul className="grid gap-2 md:grid-cols-2">
      {fichas.map((f, i) => <li key={f.zona ?? i} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-950/60 p-2 text-sm">
        <div className="w-full"><strong>{f.nombre}</strong> · {f.puesto === undefined ? "Banquillo" : `Puesto ${f.puesto + 1}`}
          {f.zona && " · " + (lugares.find(l => l.clave === f.zona)?.nombre ?? f.zona)}</div>
        {!builder && f.puesto !== undefined && !team[f.puesto].isFake && (
          <EquipoCombate key={f.nombre} slot={team[f.puesto]} index={f.puesto}
            update={patch => setTeam(prev => prev.map((s,j) =>
              j === f.puesto && s.name === team[j].name ? { ...s, ...patch } : s))} />
        )}
        {f.puesto===undefined ? <button disabled={ocupado} className="min-h-11 rounded-lg bg-emerald-900 px-3"
          onClick={()=>aplicar([{f,puesto}])}>Entrar al puesto {puesto+1} · {team[puesto].name || "Libre"}</button>
          : <MovimientosZ key={f.nombre} slot={team[f.puesto]} cambiar={moves=>setTeam(prev=>prev.map((s,i)=>i===f.puesto && s.name===team[i].name?{...s,moves}:s))}/>}
        {pasosDesde(f.nombre).map(p => <button key={p.a} disabled={ocupado} onClick={() => cambiar(f, p.a)}
          className="min-h-11 rounded-lg bg-sky-900 px-3 text-sky-100">Evolucionar a {p.a} · {p.nivel ? `Nv. ${p.nivel}` : p.metodo}</button>)}
        <button disabled={ocupado} onClick={() => cambiar(f)} className="min-h-11 rounded-lg bg-rose-950 px-3 text-rose-200">Descartar</button>
      </li>)}
    </ul>
  </details></>;
}
