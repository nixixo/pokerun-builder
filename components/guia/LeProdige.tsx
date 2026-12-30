import { BotonPendiente } from "./listaPendientes";
import { crearPendiente, type AccionesPendientes } from "./usePendientes";
import { Desplegable, panelGuia } from "./Interfaz";
import { MapPin, Shuffle } from "lucide-react";
import type { Zone } from "./types";

// Las notas de la guía incluyen tanto ubicaciones como una misión de desbloqueo.
export function avisosProdige(zone: Pick<Zone,"notas_generales"|"objetos">) {
  const textos = [...zone.notas_generales, ...zone.objetos.map(o => o.nombre + " " + o.detalle)];
  return textos.flatMap((texto,i)=>{
    if (!/\ble prodige\b/i.test(texto)) return [];
    if (/Dandelio/i.test(texto)) return [{titulo:"Le Prodige · Desbloqueo", detalle:"Habla con Dandelio en la Isla del Olvido y con Sudowoodo en la parte alta del pueblo. Reúnelos para desbloquear varios intercambios."}];
    const detalle = /al primer .*Le Prodige/i.test(texto)
      ? textos[i+1] || texto
      : texto.split(/Nota:\s*/i).find(s=>/le prodige/i.test(s))?.replace(/^-\s*/,"").split(/, también habrá/i)[0].trim() || texto;
    return [{titulo:"Le Prodige", detalle}];
  });
}

// Las visitas fusionadas pueden incluir varios avisos. Identificar cada
// indicación por su pista original permite conservar el marcador guardado.
function ubicacion(texto:string) {
  const pistas:[RegExp,string][]=[
    [/montículo/i,"Ve a la izquierda, salta el montículo y gira a la derecha."],
    [/Centro Pokémon/i,"Planta alta del Centro Pokémon."],
    [/árbol/i,"Corta el árbol a mitad de la ruta."],
    [/celda/i,"Celda central. Activa la palanca de abajo a la izquierda."],
    [/Crisanto/i,"Desde Crisanto, ve al sur y a la izquierda. Usa Surf hasta la isla."],
    [/zona central/i,"Usa Surf en la zona central."],
    [/banco/i,"En un banco de la parte alta."],
    [/Dandelio/i,"Reúne a Dandelio de la Isla del Olvido con Sudowoodo en la parte alta del pueblo."],
    [/hojas/i,"Entre las hojas, abajo a la izquierda."],
    [/Carpa Principal/i,"Rompe la roca sobre la Carpa Principal."],
    [/Estación Luminalia/i,"Estación Luminalia."],
  ];
  return pistas.find(([patron])=>patron.test(texto))?.[1] ?? texto;
}

export function LeProdige({zone,pendientes}:{zone:Zone;pendientes?:AccionesPendientes}) {
  return avisosProdige(zone).map(({titulo,detalle})=>{
    const especial=titulo!=="Le Prodige";
    const lugar=ubicacion(detalle);
    const entry=crearPendiente(zone,"Le Prodige",titulo,detalle);
    return <details key={entry.id} className={`${panelGuia} w-full self-start sm:max-w-sm`}>
      <Desplegable principal>
        <Shuffle aria-hidden="true" className="size-4 shrink-0 text-sky-300"/>
        {titulo}
        {!especial && <span className="text-xs font-normal text-slate-400">Intercambio</span>}
      </Desplegable>
      <div className="flex items-center gap-2 border-t border-slate-700/50 px-3 py-2">
        <div className="min-w-0 flex-1 text-xs leading-relaxed">
          <p className="flex gap-1.5 text-slate-200"><MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-sky-300"/>{lugar}</p>
          <p className="mt-1 pl-5 text-slate-300">{especial ? "Permite varios intercambios" : "Cualquier Pokémon · Una sola oferta"}</p>
        </div>
        {pendientes && <BotonPendiente actions={pendientes} entry={{...entry,detalle:lugar}}/>}
      </div>
    </details>;
  });
}
