import { useGuidePreference } from "@/games/useGuidePreference";
import { codecJson } from "@/components/shared/preferenciaLocal";
import { REQUISITO_LABEL } from "./requisitos";
import type { Requisito, Zone } from "./types";

import { useEffect, useMemo } from "react";
import type { ProgresoColeccion } from "./zona/piezas";
import type { SectionId } from "./zona/zoneSections";
import { collectionId } from "./progressIdentity";

export const seccionPendiente = {
  Objeto:"objetos", Encuentro:"pokemon", MT:"mts", Nido:null, Habitante:null,
  Página:null, Regalo:null, Zona:null, Combate:null, Entrenador:"entrenadores", Nota:"notas",
  Intercambio:"intercambios", Conversión:"conversiones", Inicial:"inicial", "Le Prodige":null,
} satisfies Record<string, SectionId|null>;

export type Pendiente = {
  id: string;
  zonaId: string;
  zonaNombre: string;
  tipo: keyof typeof seccionPendiente;
  nombre: string;
  detalle: string;
  requisitos: Requisito[];
};

export function crearPendiente(
  zona: Pick<Zone, "id" | "zona">,
  tipo: Pendiente["tipo"],
  nombre: string,
  detalle: string,
  requisitos: Requisito[] = [],
): Pendiente {
  // El ID usa la visita original y la descripción para distinguir dos
  // ejemplares del mismo objeto sin depender del orden de las tarjetas.
  return {
    id: tipo === "MT" ? idMt(nombre) : JSON.stringify([zona.id, tipo, nombre, detalle]),
    zonaId: zona.id,
    zonaNombre: zona.zona,
    tipo,
    nombre,
    detalle,
    requisitos,
  };
}

export function esPendiente(value: unknown): value is Pendiente {
  if (typeof value !== "object" || value === null) return false;
  const p = value as Partial<Pendiente>;
  return typeof p.id === "string" && typeof p.zonaId === "string" &&
    typeof p.zonaNombre === "string" && typeof p.nombre === "string" &&
    typeof p.detalle === "string" &&
    typeof p.tipo === "string" && Object.hasOwn(seccionPendiente,p.tipo) &&
    Array.isArray(p.requisitos) &&
    p.requisitos.every((r) => typeof r === "string" && Object.hasOwn(REQUISITO_LABEL, r));
}

const VACIO: Pendiente[] = [];
const codecPendientes = codecJson<Pendiente[]>((value) => Array.isArray(value) ? value.filter(esPendiente) : null);

// Compartir la marca entre visitas, sin confundir las dos MT14 de distinto nombre.
export function idMt(nombre:string) {
  return "mt:"+nombre.toLowerCase().replace(/^mt\s*0*/, "").replace(/\s/g,"");
}

export function pendientePagina(zona:Zone, i:number) {
  const pagina=zona.pagina_alquimia;
  const detalle=(i===0 ? pagina?.descripcion : pagina?.adicionales?.[i-1]) ?? "";
  return {...crearPendiente(zona,"Página","Página de alquimia",detalle,pagina?.requisitos),
    id:collectionId(zona,"paginas-alquimia",i)};
}

function progresoDe(p:Pendiente,zones:Zone[],c:ProgresoColeccion) {
  const z=zones.findIndex(zone=>zone.id===p.zonaId);
  if(z<0) return;
  const zona=zones[z];
  switch(p.tipo) {
    case "Nido":
      return {hecho:c.isNidoChecked(z), completar:()=>c.toggleNido(z)};
    case "Habitante":
      return {hecho:c.isHabitanteChecked(z), completar:()=>c.toggleHabitante(z)};
    case "Página": {
      const i=[0,...(zona.pagina_alquimia?.adicionales ?? []).map((_,j)=>j+1)]
        .find(j=>collectionId(zona,"paginas-alquimia",j)===p.id);
      if(i!==undefined) return {hecho:c.isPaginaChecked(z,i), completar:()=>c.togglePagina(z,i)};
      break;
    }
    case "MT": {
      const i=zona.mts.findIndex(m=>idMt(m.numero+" · "+m.movimiento)===p.id);
      if(i>=0) return {hecho:c.isMtChecked(z,i), completar:()=>c.toggleMt(z,i)};
    }
  }
}

export function usePendientes(zones:Zone[], collection:ProgresoColeccion) {
  const [guardados, setEntries] = useGuidePreference("guia:pendientes:v1", VACIO, codecPendientes);
  const {unicos,entries,limpiar}=useMemo(()=>{
    const unicos=new Map<string,Pendiente>();
    let limpiar=false;
    for(const entry of guardados) {
      const id=entry.tipo==="MT" ? idMt(entry.nombre) : entry.id;
      const p=id===entry.id ? entry : {...entry,id};
      if(id!==entry.id) limpiar=true;
      if(unicos.has(id) || progresoDe(p,zones,collection)?.hecho) limpiar=true;
      else unicos.set(id,p);
    }
    return {unicos,entries:[...unicos.values()],limpiar};
  },[guardados,zones,collection]);
  // Migrar también partidas importadas y evitar que reaparezcan al desmarcar.
  useEffect(()=>{
    if(limpiar && zones.length) setEntries(prev=>prev===guardados ? entries : prev);
  },[limpiar,zones,guardados,entries,setEntries]);
  return {
    entries,
    isPending: (id: string) => unicos.has(id),
    toggle: (entry: Pendiente) => setEntries(unicos.has(entry.id)
      ? entries.filter(({id})=>id!==entry.id) : [...entries,entry]),
    completar: (id: string) => {
      const entry=unicos.get(id);
      if(entry) progresoDe(entry,zones,collection)?.completar();
      setEntries(entries.filter(p=>p.id!==id));
    },
  };
}

export type AccionesPendientes = Pick<ReturnType<typeof usePendientes>, "isPending" | "toggle">;
