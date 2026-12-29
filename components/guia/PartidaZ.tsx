import { useSearchParams } from "next/navigation";
import { NavegacionZ } from "./NavegacionZ";
import { Suspense,useState } from "react";
import { codecJson,usePreferenciaLocal } from "../shared/preferenciaLocal";
import { useCapturasNuzlocke } from "./capturasNuzlocke";
import { EquipoGuia } from "./EquipoGuia";
import { useZonesData } from "./useZonesData";
import { resolverLugares } from "./lugares";

const vacio:string[]=[];
const codec=codecJson<string[]>(v=>Array.isArray(v)?v.filter(n=>typeof n==="string"):null);
function Gestion(){
  const [historial,guardar]=usePreferenciaLocal("guia:capturas:v1",vacio,codec);
  const progreso=useCapturasNuzlocke();
  const {zones}=useZonesData();
  return <EquipoGuia historial={historial} guardar={guardar} progreso={progreso} lugares={resolverLugares(zones)} builder/>;
}
export function PartidaZ(){
  return <Suspense fallback={null}><Ruta/></Suspense>;
}
function Ruta(){
  const parametros=useSearchParams();
  const directo=parametros.get("equipo")==="z";
  return <Panel key={String(directo)} directo={directo}/>;
}
function Panel({directo}:{directo:boolean}){
  const [abierto,abrir]=useState(directo);
  return <section id="planificar" className="my-3 min-w-0 rounded-xl border border-sky-800 bg-slate-950 p-2 text-sm text-white">
    <NavegacionZ abierto={abierto} abrir={()=>abrir(!abierto)}/>
    {abierto && <Gestion/>}
  </section>
}
