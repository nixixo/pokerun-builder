import { TYPE_COLORS } from "./typeColors";
import { useState } from "react";
import { catalogMove } from "@/components/team-builder/data/moveData";
import { getGameCatalog } from "../team-builder/data/gameCatalog";
import { EMPTY_MOVE } from "../team-builder/utils/moveHelpers";
import type { MoveZ } from "../team-builder/types/pokemonZ";
import type { Slot, Move } from "../team-builder/types";
import { canon } from "@/components/shared/combate/efectos";
import { ChevronDown, Pencil, Plus, Search, Swords, Trash2, X } from "lucide-react";
import { Modal } from "../shared/Modal";
import { CategoryIcon } from "../shared/CategoryIcon";
import { EstadoVacio } from "../shared/EstadoVacio";
import { TYPE_LABEL_ES } from "./TipoCombate";
import { moveTypeChipStyle } from "./typeColors";
import { findCatalogMove } from "../team-builder/data/moveData";

const categorias = { Physical:"Físico", Special:"Especial", Status:"Estado" };

function TarjetaMovimiento({m, editar, detalle=false}:{m:Move; editar?:boolean; detalle?:boolean}) {
  const color = TYPE_COLORS[m.type || ""] || "#94a3b8";
  const tipo = TYPE_LABEL_ES[m.type as keyof typeof TYPE_LABEL_ES];
  return <span className="flex h-full min-w-0 flex-col justify-center gap-1.5 rounded-xl border p-2 text-left text-slate-100"
    style={{borderColor:color+"55", background:"linear-gradient(115deg,"+color+"21,#0b1426 80%)"}}>
    <span className="flex items-center gap-1.5">
      <span className="shrink-0"><CategoryIcon cat={m.category} size={18}/></span>
      <strong className="min-w-0 flex-1 text-sm leading-tight [overflow-wrap:anywhere]">{m.nameEs || m.name}</strong>
      {editar && <Pencil className="size-3.5 shrink-0 text-slate-400"/>}
    </span>
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
      {tipo && <span className="rounded-full border px-2 py-0.5 font-semibold" style={moveTypeChipStyle(m.type ?? null)}>{tipo}</span>}
      {categorias[m.category]}
    </span>
    <span className="grid grid-cols-3 gap-1 text-center text-xs font-semibold tabular-nums">
      <span className="rounded-md bg-orange-400/10 py-1 text-orange-300">Pot. {m.power || "—"}</span>
      <span className="rounded-md bg-emerald-400/10 py-1 text-emerald-300">Prec. {m.accuracy ? m.accuracy+"%" : "—"}</span>
      <span className="rounded-md bg-sky-400/10 py-1 text-sky-300">PP {m.pp || "—"}</span>
    </span>
    {detalle && m.descriptionEs && <span className="text-xs leading-relaxed text-slate-300">{m.descriptionEs}</span>}
  </span>;
}

export function MovimientosZ({slot, cambiar}:{slot:Slot; cambiar?:(moves:Move[])=>void}){
  const [lista, cargar]=useState<MoveZ[]>();
  const [indice, elegir]=useState(-1);
  const [texto,buscar]=useState("");
  const [error, avisar]=useState(false);
  async function catalogo(){
    if(lista) return;
    avisar(false);
    try { cargar(await getGameCatalog("pokemon-z")!.moves()); } catch { avisar(true); }
  }
  function aplicar(m:Move){
    cambiar?.(slot.moves.map((anterior,i)=>i===indice?m:anterior));
    elegir(-1);
  }
  const movimientos=slot.moves.map(m=>{
    const datos=lista && m.name && findCatalogMove(lista,m.nameEs || m.name);
    return datos ? catalogMove(datos) : m;
  });
  const actual=movimientos[indice];
  const filtro=canon(texto);
  const resultados=lista?.filter(m=>canon(m.name).includes(filtro) &&
    !movimientos.some((a,i)=>i!==indice && a.name===m.name)).slice(0,24);
  const total=movimientos.filter(m=>m.name).length;
  if (!cambiar && !total) return null;
  return <details onToggle={e=>{if(e.currentTarget.open) void catalogo();}}
    className="group w-full min-w-0 rounded-xl border border-sky-900/70 bg-slate-950/60 px-2 open:pb-2">
    <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-1 font-semibold text-sky-100">
      <Swords className="size-4 text-sky-300"/> Movimientos · {total}/4
      <ChevronDown className="ml-auto size-4 text-sky-300 group-open:rotate-180"/>
    </summary>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(14rem,48%)),1fr))] gap-2">{movimientos.map((m,i)=>
      cambiar ? <button key={i} aria-label={`${i+1} · ${m.nameEs || m.name || "Elegir"}`}
        className="min-w-0 rounded-xl transition hover:bg-sky-500/10 focus-visible:outline-sky-300"
        onClick={()=>{elegir(i);buscar("");void catalogo();}}>
        {m.name ? <TarjetaMovimiento m={m} editar/> : <span className="flex h-full min-h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-slate-600 text-sm text-sky-200"><Plus className="size-4"/>Movimiento {i+1}</span>}
      </button> : m.name && <TarjetaMovimiento key={i} m={m}/>
    )}</div>
    {actual && <Modal label="Elegir movimiento" onClose={()=>elegir(-1)} className="flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-sm">
      <section className="flex max-h-full w-full max-w-lg flex-col rounded-2xl border border-sky-800 bg-slate-950 p-3 text-slate-100">
        <header className="flex items-center gap-2">
          <h3 className="min-w-0 flex-1 break-words text-sm font-bold">{actual.name ? "Cambiar "+(actual.nameEs || actual.name) : slot.name+" · Movimiento "+(indice+1)}</h3>
          {actual.name && <button className="grid size-11 shrink-0 place-items-center rounded-xl bg-rose-500/10 text-rose-300" aria-label="Quitar movimiento" onClick={()=>aplicar(EMPTY_MOVE())}><Trash2 className="size-5"/></button>}
          <button aria-label="Cancelar" className="grid size-11 shrink-0 place-items-center rounded-xl bg-slate-800" onClick={()=>elegir(-1)}><X className="size-5"/></button>
        </header>
        <label className="my-2 flex shrink-0 items-center gap-2 rounded-xl border border-slate-600 bg-slate-900 px-3 focus-within:border-sky-400">
          <Search className="size-4 text-sky-300"/>
          <input type="search" className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-white outline-none" placeholder="Buscar movimiento" value={texto} onChange={e=>buscar(e.target.value)} />
        </label>
        <p className="mb-2 text-xs text-slate-400">Catálogo completo · comprueba si {slot.name} puede aprenderlo.</p>
        <div key={texto} className="min-h-0 overflow-y-auto overscroll-contain">
          {error ? <EstadoVacio titulo="No se pudo cargar el catálogo"/> : !resultados ? <p role="status">Cargando…</p> :
            !resultados.length ? <EstadoVacio titulo="Sin movimientos disponibles"/> : resultados.map(m=>
              <button key={m.internalName} aria-label={m.name+" · "+categorias[catalogMove(m).category]}
                className="mb-2 block w-full rounded-xl hover:bg-sky-400/10 focus-visible:outline-sky-300 focus-visible:-outline-offset-2" onClick={()=>aplicar(catalogMove(m))}>
                <TarjetaMovimiento m={catalogMove(m)} detalle/>
              </button>)}
        </div>
      </section>
    </Modal>}
  </details>;
}
