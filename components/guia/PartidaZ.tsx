"use client";

import { useSearchParams } from "next/navigation";
import { NavegacionZ } from "./NavegacionZ";
import { Suspense,useState } from "react";
import { usePartidaZ } from "./usePartidaZ";
import { EquipoGuia } from "./EquipoGuia";

function Gestion() {
  const partida = usePartidaZ();
  return <EquipoGuia partida={partida} builder />;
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
