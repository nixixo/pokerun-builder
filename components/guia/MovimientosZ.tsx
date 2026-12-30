import { TYPE_COLORS } from "./typeColors";
import { useState } from "react";
import { catalogMove } from "@/components/team-builder/data/moveData";
import { getGameCatalog } from "../team-builder/data/gameCatalog";
import { EMPTY_MOVE } from "../team-builder/utils/moveHelpers";
import type { MoveZ } from "../team-builder/types/pokemonZ";
import type { Slot, Move } from "../team-builder/types";
import { canon } from "@/components/shared/combate/efectos";

export function MovimientosZ({slot, cambiar}:{slot:Slot; cambiar:(moves:Move[])=>void}){
  const [lista, cargar]=useState<MoveZ[]>([]);
  const [indice, elegir]=useState(-1);
  const [texto,buscar]=useState("");
  const [error, avisar]=useState(false);
  function aplicar(m:Move){
    cambiar(slot.moves.map((anterior,i)=>i===indice?m:anterior));
    elegir(-1);
  }
  return <details className="w-full min-w-0 rounded-xl border border-sky-900 bg-slate-950/50 px-2 open:pb-2">
    <summary className="cursor-pointer py-3 text-sky-200">Movimientos · {slot.moves.filter(m=>m.name).length}/4</summary>
    <div className="grid grid-cols-2 gap-1">{slot.moves.map((m,i)=>
      <button key={i} aria-pressed={indice===i} style={{borderLeftColor:TYPE_COLORS[m.type || ""] || "#475569"}} className="min-h-11 break-words rounded-lg border-l-4 bg-slate-800 px-2 text-left text-sm aria-pressed:bg-sky-800"
        onClick={async()=>{
          elegir(i);buscar("");avisar(false);
          try { cargar(await getGameCatalog("pokemon-z")!.moves()); } catch { avisar(true); }
        }}>{i+1} · {m.nameEs || m.name || "Elegir"}</button>)}</div>
    {indice>=0 && <div className="my-2">
      <input className="min-h-11 w-full rounded bg-slate-800 px-2 text-base" placeholder="Buscar movimiento" value={texto} onChange={e=>buscar(e.target.value)} />
      <div className="flex justify-between"><button className="min-h-11 text-rose-200" onClick={()=>aplicar(EMPTY_MOVE())}>Quitar movimiento</button>
      <button onClick={()=>elegir(-1)}>Cancelar</button></div>
      {error ? "No se pudo cargar el catálogo. Vuelve a elegir el puesto." : <p>Catálogo de Pokémon Z · comprueba que lo pueda aprender.</p>}
      {lista.filter(m=>canon(m.name).includes(canon(texto)) && !slot.moves.some((a,i)=>i!==indice && a.name===m.name)).slice(0,12).map(m=>
        <button key={m.internalName} className="min-h-11 w-full border-b border-slate-700 text-left" onClick={()=>aplicar(catalogMove(m))}>{m.name} · {m.power || "—"}</button>)}
    </div>}
  </details>
}
