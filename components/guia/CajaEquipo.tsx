import { useGuideGame } from "@/games/context";
import { AgregarReserva } from "./AgregarReserva";
import { spriteVariante } from "./nombresZ";
import { EstadoVacio } from "../shared/EstadoVacio";
import styles from "./CajaEquipo.module.css";
import { useState, type ReactNode } from "react";
import { ArrowRightLeft, Boxes, Check, ChevronLeft, ChevronRight, Plus, Search, X } from "lucide-react";
import { Modal } from "../shared/Modal";
import { claveEspecie } from "../shared/normalizar";
import type { Slot } from "../team-builder/types";
import { clave, type Ficha } from "./banquillo";
import { ZoneSpriteImg } from "./zoneSpriteImage";
import { TYPE_COLORS } from "./typeColors";
import { TypeBadge } from "./TipoCombate";
import { useGuideSprites } from "./useGuideSprites";
import { useSpeciesData } from "./useSpeciesData";

const control = "grid size-11 shrink-0 place-items-center rounded-xl bg-white/5 text-cyan-100 hover:bg-white/15 disabled:opacity-30";
const capacidad = 30;

export function CajaEquipo({agregar,team,fichas,reserva,ocupado,error,intercambiar,ficha}: {
  team: Slot[];
  fichas: Ficha[];
  reserva: (f:Ficha)=>Slot|null;
  agregar: (nombre: string) => void;
  ocupado: boolean;
  error: string;
  intercambiar: (f:Ficha, puesto:number)=>Promise<boolean>;
  ficha: (f:Ficha,limpiar:()=>void)=>ReactNode;
}) {
  const isZ = useGuideGame().guide.profile === "z";
  const {getSpriteUrl} = useGuideSprites();
  const {getSpeciesInfo} = useSpeciesData();
  const [activo, seleccionar] = useState<number>();
  const [abierta, abrir] = useState(false);
  const [id, elegir] = useState("");
  const [destino, apuntar] = useState<number>();
  const [alta, abrirAlta] = useState(false);
  const [detalle, ampliar] = useState(false);
  const [texto, buscar] = useState("");
  const [pagina, navegar] = useState(0);
  const [mensaje, anunciar] = useState("");
  const banco = fichas.filter(f=>f.puesto===undefined);
  const titular = fichas.find(f=>f.puesto===activo && activo!==undefined);
  const seleccion = banco.find(f=>clave(f)===id);
  const tipos = (nombre:string)=>getSpeciesInfo(nombre)?.types ?? [];
  const filtrados = banco.filter(f=>claveEspecie(f.nombre).includes(claveEspecie(texto)));
  const total = Math.max(1,Math.ceil(filtrados.length/capacidad));
  const actual = Math.min(pagina,total-1);
  const visibles = filtrados.slice(actual*capacidad,(actual+1)*capacidad);
  function elegirReserva(nueva="") {
    elegir(nueva);
    ampliar(false);
    apuntar(undefined);
    anunciar("");
  }
  function cerrar() {
    if (ocupado) return;
    abrir(false);
    elegirReserva();
    buscar("");
    navegar(0);
  }
  function icono(nombre:string, url?:string|null) {
    return nombre ? <ZoneSpriteImg rawUrl={(isZ ? spriteVariante(nombre) : null) || url || getSpriteUrl(nombre)} alt="" className="aspect-square w-[78%] max-w-12 object-contain drop-shadow-md [image-rendering:pixelated]" placeholderClassName="size-6 opacity-60"/>
      : <Plus className="size-4 text-slate-400"/>;
  }
  function puestos(caja:boolean) {
    return <div className="grid grid-cols-6 gap-1" role="group" aria-label={caja?"Destino del intercambio":"Titulares"}>
      {team.map((s,i)=>{
        const marcado = (caja ? destino : activo)===i;
        return <button key={i} disabled={ocupado || (caja ? !seleccion : !s.name && !banco.length)}
          aria-label={`${caja?"Destino":"Ficha"} ${i+1} · ${s.name || "Libre"}`} title={s.name || "Libre"}
          aria-pressed={marcado}
          onClick={()=>caja ? apuntar(i) : s.name ? seleccionar(marcado ? undefined : i) : abrir(true)}
          className="relative grid min-h-11 min-w-0 place-items-center rounded-xl border border-slate-700 bg-slate-950/80 pt-1 transition hover:border-cyan-300 aria-pressed:border-cyan-300 aria-pressed:bg-cyan-900/60 aria-pressed:ring-1 aria-pressed:ring-cyan-300">
          <span className="absolute left-1 top-0 text-[10px] font-bold text-cyan-200">{i+1}</span>
          {icono(s.name,s.sprite)}
          {s.name && <span className="w-full truncate px-0.5 pb-1 text-[10px] text-slate-200">{s.name}</span>}
        </button>;
      })}
    </div>;
  }
  return <section aria-label="Mi equipo y banquillo" className="min-w-0 w-full row-start-2 lg:row-start-auto rounded-2xl border border-sky-800/70 bg-gradient-to-br from-sky-950 to-slate-950 p-2 text-slate-100">
    <div className="mb-2 flex items-center justify-between gap-1">
      <h3 className="pl-1 text-sm font-semibold">Mi equipo</h3>
      <button className="flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/30 bg-cyan-400/10 px-3 text-sm font-semibold text-cyan-100 hover:bg-cyan-400/20" onClick={()=>abrir(true)}>
        <Boxes className="size-4"/>Banquillo <span className="rounded-md bg-cyan-200 px-1.5 text-slate-950">{banco.length}</span>
      </button>
    </div>
    {puestos(false)}
    {titular && ficha(titular,()=>seleccionar(undefined))}
    {abierta && <Modal label="Caja del banquillo" onClose={cerrar} className="flex items-center justify-center bg-slate-950/85 p-1.5 backdrop-blur-sm">
      <div className={styles.caja+" flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-cyan-700 bg-[#09172b] text-slate-100 shadow-2xl"}>
        <header className="flex items-center gap-2 bg-gradient-to-r from-teal-800 via-cyan-900 to-slate-900 px-2 py-1">
          <Boxes className="ml-1 size-6 text-cyan-200"/>
          <h3 className="flex-1 font-bold">Banquillo <span className="text-sm text-cyan-200">{banco.length}</span></h3>
          <button aria-label="Añadir Pokémon" disabled={ocupado} onClick={()=>abrirAlta(true)}
            className="flex min-h-11 items-center gap-1 rounded-xl bg-cyan-300 px-3 text-sm font-bold text-slate-950"><Plus size={16}/>Añadir</button>
          <button disabled={ocupado} className={control} aria-label="Cerrar caja" onClick={cerrar}><X/></button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-2">
          {!!banco.length && <div className="mb-2 flex items-center gap-1">
            <label className="flex min-h-11 min-w-0 flex-1 items-center gap-1 rounded-xl bg-slate-950 px-2">
              <Search className="size-4 shrink-0 text-cyan-300"/>
              <input type="search" aria-label="Buscar en el banquillo" placeholder="Pokémon" value={texto} disabled={ocupado}
                className="w-full min-w-0 text-base text-white placeholder:text-slate-400" onChange={e=>{buscar(e.target.value);navegar(0);elegirReserva();}}/>
            </label>
            <button className={control} aria-label="Caja anterior" disabled={!actual || ocupado} onClick={()=>{navegar(actual-1);elegirReserva();}}><ChevronLeft/></button>
            <span className="text-sm font-semibold tabular-nums">Caja {actual+1}/{total}</span>
            <button className={control} aria-label="Caja siguiente" disabled={actual+1>=total || ocupado} onClick={()=>{navegar(actual+1);elegirReserva();}}><ChevronRight/></button>
          </div>}
          {visibles.length ? <div className={styles.cuadricula+" grid grid-cols-6 gap-1 rounded-2xl border border-teal-300/30 bg-[radial-gradient(ellipse_at_top,#176675,#0a3449_65%,#10243e)] p-1"}>
            {Array.from({length:capacidad},(_,i)=>{
              const f=visibles[i];
              if(!f) return <span key={i} className="grid aspect-square place-items-center rounded-lg border border-dashed border-cyan-100/10 bg-slate-950/15"><span className="size-1 rounded-full bg-white/15"/></span>;
              const color=TYPE_COLORS[tipos(f.nombre)[0]] || "#67e8f9";
              return <button key={i} disabled={ocupado} aria-label={`Reserva ${f.nombre} · ${actual*capacidad+i+1}`} title={f.nombre}
                aria-pressed={seleccion===f} onClick={()=>elegirReserva(clave(f))}
                className={styles.reserva+" relative grid aspect-square min-w-0 place-items-center rounded-lg border border-white/10 bg-slate-950/35 transition hover:border-cyan-100 aria-pressed:border-yellow-200 aria-pressed:bg-amber-200/20 aria-pressed:ring-2 aria-pressed:ring-yellow-200"}>
                {icono(f.nombre,reserva(f)?.sprite)}
                <span className={styles.nombre}>{f.nombre}</span>
                <span className="absolute inset-x-1/3 bottom-0 h-0.5 rounded-full" style={{backgroundColor:color}}/>
                {seleccion===f && <Check className="absolute right-0 top-0 size-4 rounded-full bg-yellow-200 text-slate-950"/>}
              </button>;
            })}
          </div> : banco.length ? <EstadoVacio titulo="Sin coincidencias" detalle="Prueba con otro nombre."/> :
            <EstadoVacio titulo="Banquillo vacío" detalle="Aquí aparecerán tus capturas que no estén en el equipo."/>}
        </div>
        {(!!visibles.length || !!mensaje) && <footer className="max-h-[54dvh] shrink-0 overflow-y-auto border-t border-sky-800 bg-slate-900 p-2">
          {seleccion ? <>
            <div className="mb-2 flex items-center gap-2">
              <div className="w-12 shrink-0">{icono(seleccion.nombre,reserva(seleccion)?.sprite)}</div>
              <div className="min-w-0 flex-1"><strong className="break-words">{seleccion.nombre}</strong>
                <div className="flex flex-wrap gap-1">{tipos(seleccion.nombre).map(t=><TypeBadge key={t} type={t}/>)}</div>
              </div>
              <button className="min-h-11 rounded-xl bg-sky-900 px-3 text-sm font-semibold" onClick={()=>ampliar(true)}>Ver ficha</button>
            </div>
            {puestos(true)}
            {destino!==undefined && <button disabled={ocupado} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-2 font-bold text-slate-950"
              onClick={async()=>{
                if(await intercambiar(seleccion,destino)){
                  elegirReserva();
                  buscar("");
                  seleccionar(destino);
                  anunciar(`${seleccion.nombre} entró al puesto ${destino+1}.`);
                }
              }}><ArrowRightLeft className="size-5"/>{team[destino].name ? `Cambiar a ${team[destino].name} por ${seleccion.nombre}` : `Poner a ${seleccion.nombre} en el puesto ${destino+1}`}</button>}
          </> : <p role="status" className="py-2 text-center text-sm text-cyan-100">{mensaje || "Selecciona una reserva"}</p>}
          {error && <p role="alert" className="text-rose-200">{error}</p>}
        </footer>}
        {alta && <AgregarReserva cerrar={()=>abrirAlta(false)} agregar={nombre=>{
          agregar(nombre);
          elegirReserva();
          buscar("");
          navegar(Math.floor(banco.length/capacidad));
          anunciar(nombre+" se añadió al banquillo.");
          abrirAlta(false);
        }}/>}
        {detalle && seleccion && <Modal label="Ficha de reserva" onClose={()=>ampliar(false)} className="flex items-center justify-center bg-slate-950/85 p-2">
          <div className="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl bg-slate-900 p-2">
            <button className="flex min-h-11 items-center gap-1 text-cyan-200" onClick={()=>ampliar(false)}><ChevronLeft/>Volver a la caja</button>
            {ficha(seleccion,()=>elegirReserva())}
            {error && <p role="alert" className="text-rose-200">{error}</p>}
          </div>
        </Modal>}
      </div>
    </Modal>}
  </section>;
}
