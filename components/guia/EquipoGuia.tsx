import { useGuideGame } from "@/games/context";
import { ChevronsUp, Trash2 } from "lucide-react";
import { Miniatura } from "./PlanVisual";
import { useGuideSprites } from "./useGuideSprites";
import { useSpeciesData } from "./useSpeciesData";
import { CajaEquipo } from "./CajaEquipo";
import { CabeceraFicha } from "./CabeceraFicha";
import { MovimientosEquipo } from "./MovimientosEquipo";
import { useBanquillo } from "./useBanquillo";
import { EquipoCombate } from "@/components/shared/EquipoCombate";
import { habilidadActiva } from "@/components/shared/equipamiento";
import { useState } from "react";
import { especieEquipo, clave, intercambiar, reservaDe, type Cambio, type Ficha } from "./banquillo";
import { EMPTY_SLOT, useActiveTeam } from "@/components/team-builder/hooks/useTeamStorage";
import type { Partida } from "./usePartidaGuia";
import { datosParaGuia } from "./capturarParaBuilder";
import { useEvolutions } from "./useEvolutions";

export function EquipoGuia({ partida }: { partida: Partida }) {
  const { historial, guardar, nuzlocke: progreso, localidades: lugares } = partida;
  const { id: gameId, label } = useGuideGame();
  const [team, setTeam] = useActiveTeam(gameId);
  const {getSpriteUrl} = useGuideSprites();
  const {getSpeciesInfo} = useSpeciesData();
  const { pasosDesde } = useEvolutions();
  const [ocupado, bloquear] = useState(false);
  const [error, avisar] = useState("");
  const { fichas, reservas, guardarReservas } = useBanquillo(partida, team);
  const reserva = (f: Ficha) => reservaDe(f, reservas);
  async function aplicar(cambios: Cambio[]) {
    if (ocupado || !cambios.length) return false;
    bloquear(true);
    avisar("");
    try {
      const lote = await Promise.all(cambios.map(async cambio => ({
        ...cambio,
        entrada: reserva(cambio.f) ?? { ...EMPTY_SLOT(), ...await datosParaGuia({ nombre: cambio.f.nombre }, gameId) },
      })));
      const { nuevo, copia, altas, manuales } = intercambiar(team, fichas, reservas, lote, historial.length, progreso.activo);
      setTeam(prev=>{
        if(JSON.stringify(prev)!==JSON.stringify(team)) throw new Error("El equipo cambió. Vuelve a intentarlo.");
        return nuevo;
      });
      guardarReservas(copia);
      for (const { zona, nombre } of manuales) progreso.registrar(zona, "capturado", nombre);
      if(altas.length) guardar(prev=>[...prev,...altas]);
      return true;
    }catch(e){avisar(e instanceof Error?e.message:"No se pudo cambiar el equipo.");return false;}
    finally{bloquear(false);}
  }
  function agregar(nombre: string) {
    // Vincular primero titulares del builder sin registro para que no absorban la nueva reserva.
    const titulares = fichas.filter(f => f.puesto !== undefined && f.indice === undefined &&
      !f.zona && especieEquipo(f.nombre) === especieEquipo(nombre));
    const altas = [...titulares.map(f => f.nombre), nombre];
    if (progreso.activo) {
      altas.forEach(n => progreso.registrar("manual:" + crypto.randomUUID(), "capturado", n));
    } else {
      guardar(prev => [...prev, ...altas]);
    }
    avisar("");
  }

  async function cambiar({ nombre, zona, indice, puesto }: Ficha, destino?: string, limpiar?:()=>void) {
    if (ocupado) return;
    if (!destino && !window.confirm(`¿Descartar a ${nombre}?${puesto !== undefined ? " Saldrá del equipo de " + label + "." : ""}${zona && !zona.startsWith("manual:") ? " La localidad quedará como perdida." : ""}`)) return;
    bloquear(true);
    avisar("");
    try {
      const datos = destino ? await datosParaGuia({ nombre: destino }, gameId) : null;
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
      if (zona) progreso.registrar(zona, datos ? "capturado" : zona.startsWith("manual:") ? "pendiente" : "perdido", datos?.name ?? nombre);
      if (indice !== undefined) guardar(prev => prev.flatMap((n, i) =>
        i !== indice || n !== nombre ? [n] : datos ? [datos.name ?? destino ?? nombre] : []));
      limpiar?.();
    } catch {
      avisar("No se pudo aplicar el cambio. Revisa el equipo y la descarga del catálogo.");
    } finally {
      bloquear(false);
    }
  }

  return <>
  {error && <p role="alert" className="my-2 rounded-xl border border-rose-400/30 bg-rose-950/50 p-3 text-sm text-rose-200">{error}</p>}
  <CajaEquipo agregar={agregar} team={team} fichas={fichas} reserva={reserva} ocupado={ocupado} error={error}
    intercambiar={(f,puesto)=>aplicar([{f,puesto}])}
    ficha={(f,limpiar)=>{
      const slot=f.puesto===undefined ? reserva(f) : team[f.puesto];
      const info=getSpeciesInfo(f.nombre);
      const pasos=pasosDesde(f.nombre);
      return <article key={f.nombre} aria-label={`Datos de ${f.nombre}`} className="mt-2 grid min-w-0 grid-cols-1 gap-2 rounded-2xl border border-slate-700 bg-gradient-to-br from-slate-800 to-slate-950 p-2 text-sm text-slate-100">
        <CabeceraFicha f={f} info={info} url={slot?.sprite || getSpriteUrl(f.nombre)}
          zona={f.zona?.startsWith("manual:") ? "Añadido a mano" : f.zona && (lugares.find(l=>l.clave===f.zona)?.nombre ?? f.zona)}/>
        {f.puesto !== undefined && !team[f.puesto].isFake && (
          <EquipoCombate key={`equipo-${f.nombre}`} slot={team[f.puesto]} index={f.puesto}
            update={patch => setTeam(prev => prev.map((s,j) =>
              j === f.puesto && s.name === team[j].name ? { ...s, ...patch } : s))} />
        )}
        {f.puesto===undefined ? <>
          <div className="grid grid-cols-2 gap-2">
            {[["Habilidad",slot?.activeAbility || info?.habilidad],["Objeto",slot?.heldItem]].map(([nombre,valor])=>valor &&
              <div key={nombre} className="rounded-xl bg-sky-900/30 p-2"><span className="block text-xs text-sky-300">{nombre}</span>{valor}</div>)}
          </div>
          {slot && <MovimientosEquipo slot={slot}/>}
        </> : <MovimientosEquipo key={f.nombre} slot={team[f.puesto]} cambiar={moves=>setTeam(prev=>prev.map((s,i)=>i===f.puesto && s.name===team[i].name?{...s,moves}:s))}/>}
        {pasos.map(p => {
          const requisito = p.nivel ? `Nv. ${p.nivel}` : p.metodo;
          return <button key={p.a + ":" + requisito} disabled={ocupado} onClick={() => cambiar(f, p.a)}
            aria-label={`Evolucionar a ${p.a} · ${requisito}`}
            className="flex min-h-16 items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/70 p-2 text-left hover:bg-emerald-900/70 disabled:opacity-50">
            <Miniatura nombre={p.a} url={getSpriteUrl(p.a)}/>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-emerald-300">Evolucionar a</span>
              <strong className="block break-words text-base text-white">{p.a}</strong>
              <span className="text-xs text-emerald-100">{requisito}</span>
            </span>
            <ChevronsUp className="size-5 shrink-0 text-emerald-300"/>
          </button>;
        })}
        <button disabled={ocupado} onClick={() => cambiar(f,undefined,limpiar)}
          className="mt-1 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-500/20 bg-rose-950/20 text-rose-300 hover:bg-rose-950">
          <Trash2 className="size-4"/>Descartar
        </button>
      </article>;
    }}/>
  </>;
}
