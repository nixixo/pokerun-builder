import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { Modal } from "../shared/Modal";
import { EstadoVacio } from "../shared/EstadoVacio";
import { claveEspecie } from "../shared/normalizar";
import { useGuideGame } from "@/games/context";
import { getZDisplayName } from "../team-builder/utils/spriteHelpers";
import { useGuideSprites } from "./useGuideSprites";
import { Miniatura } from "./PlanVisual";

export function AgregarReserva({cerrar, agregar}: {cerrar:()=>void; agregar:(nombre:string)=>void}) {
  const [texto, buscar] = useState("");
  const {entries, getSpriteUrl, ready} = useGuideSprites();
  const isZ = useGuideGame().guide.profile === "z";
  const nombres = useMemo(()=>Array.from(new Set([
    ...entries.map(p => isZ ? getZDisplayName(p) : p.name ?? ""), ...(isZ ? ["Zigzagoon Galar", "Linoone Galar", "Farfetch'd Galar",
    "Porygon Regional", "Pikachu Regional", "Yamask Regional", "Reuniclus Regional"] : [])
  ])).filter(Boolean),[entries,isZ]);
  const clave = claveEspecie(texto);
  const opciones = clave && ready ? nombres.filter(n=>claveEspecie(n).includes(clave)) : [];
  const exacta = opciones.find(n=>n.toLowerCase()===texto.trim().toLowerCase());
  const resultados = exacta ? [exacta,...opciones.filter(n=>n!==exacta)] : opciones;
  return <Modal label="Añadir al banquillo" onClose={cerrar} className="flex items-start justify-center bg-slate-950/85 p-3 pt-[5dvh]">
    <div className="flex max-h-[85dvh] w-full max-w-sm flex-col gap-3 rounded-3xl border border-cyan-700 bg-slate-900 p-4 text-white">
      <div className="flex items-center justify-between">
        <h3 className="font-bold">Añadir al banquillo</h3>
        <button className="grid size-11 place-items-center rounded-xl bg-slate-800" aria-label="Cancelar" onClick={cerrar}><X/></button>
      </div>
      <form onSubmit={e=>{
        e.preventDefault();
        const nombre = exacta ?? (opciones.length===1 ? opciones[0] : undefined);
        if(nombre) agregar(nombre);
      }}>
        <input autoFocus type="search" autoComplete="off" aria-label="Nombre del Pokémon" placeholder="Nombre del Pokémon"
          className="min-h-12 w-full rounded-xl border border-cyan-600 bg-slate-950 px-3 text-base text-white placeholder:text-slate-400"
          value={texto} onChange={e=>buscar(e.target.value)}/>
      </form>
      {clave && !resultados.length && <EstadoVacio titulo={ready?"Sin coincidencias":"Cargando Pokédex…"} detalle={ready?"Revisa el nombre del Pokémon.":""}/>}
      {!!resultados.length && <div className="space-y-2 overflow-y-auto">
        {resultados.slice(0,8).map(n=><button key={n} onClick={()=>agregar(n)}
          className="flex w-full items-center gap-3 rounded-xl border border-sky-800 bg-sky-950 p-2 text-left font-semibold hover:bg-sky-900">
          <Miniatura nombre={n} url={getSpriteUrl(n)}/>{n}<Plus className="ml-auto text-cyan-200"/>
        </button>)}
      </div>}
    </div>
  </Modal>;
}
