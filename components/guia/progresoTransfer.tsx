import { useGameId } from "@/games/context";
import { getGame } from "@/components/team-builder/data/gameRegistry";
import { botonGuia as boton, herramienta } from "./Interfaz";
import { useRef, useState } from "react";
import { Download, Upload, Save, X } from "lucide-react";
import { Modal } from "../shared/Modal";
import { almacenLocal } from "../shared/almacenLocal";
import { MAX_COPIA_BYTES, descargarJson } from "../shared/archivosPartida";
import { alcance, exportarPartida, leerPartida, restaurarPartida, type Importacion } from "./partidaJson";
import { useStarterChoice, type Starter } from "./useStarterChoice";



export function ProgresoTransfer() {
  const id = useGameId();
  const [abierto, setAbierto] = useState(false);
  const [copia, setCopia] = useState<Importacion | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [leyendo, setLeyendo] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { setInicial } = useStarterChoice();
  function cerrar() { setAbierto(false); setCopia(null); setError(""); setMensaje(""); }
  function descargar() {
    setError("");
    try {
      const copia = exportarPartida(undefined, id);
      descargarJson(JSON.stringify(copia), (id === "pokemon-z" ? "pokerun-z-" : "pokerun-" + id + "-") + copia.fecha.slice(0,10) + ".json");
      setMensaje("Copia de progreso exportada.");
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo exportar el progreso."); }
  }
  async function seleccionar(file?: File) {
    setCopia(null); setError(""); setMensaje("");
    if (!file) return;
    setLeyendo(true);
    try {
      if (file.size > MAX_COPIA_BYTES) throw new Error("El archivo supera los 2 MB.");
      setCopia(leerPartida(await file.text(), id));
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo leer el archivo."); }
    finally { setLeyendo(false); }
  }
  function restaurar() {
    if (!copia) return;
    try {
      restaurarPartida(copia, undefined, id);
      if (copia.guia) setInicial((copia.guia.progreso.inicial || null) as Starter | null);
      setCopia(null);
      setMensaje(almacenLocal.hayPendientes() ? "Progreso restaurado en esta sesión. El navegador aún no pudo guardarlo; conserva tu copia JSON." : "Progreso importado y guardado en este navegador.");
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo importar el progreso."); }
  }
  return <>
    <button type="button" className={herramienta} onClick={() => setAbierto(true)}><Save className="size-4" />Progreso</button>
    {abierto && <Modal label="Guardar o restaurar progreso" onClose={cerrar} className="flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-sm sm:p-4">
      <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 p-3 shadow-xl sm:p-5">
        <div className="flex items-start justify-between gap-3"><h2 className="text-lg font-bold text-slate-100">Progreso de la Guía</h2><button type="button" className={boton} onClick={cerrar} aria-label="Cerrar"><X className="size-4" /></button></div>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">Guarda tu partida de {getGame(id).label} con el equipo, el banquillo y el progreso de la guía.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className={boton} onClick={descargar}><Download className="size-4" />Exportar JSON</button>
          <button type="button" className={boton} disabled={leyendo} onClick={() => input.current?.click()}><Upload className="size-4" />{leyendo ? "Leyendo…" : "Importar JSON"}</button>
          <input ref={input} type="file" accept=".json,application/json" aria-label="Archivo de progreso" className="hidden" onChange={(event) => { void seleccionar(event.target.files?.[0]); event.target.value = ""; }} />
        </div>
        {copia && <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">
          <p>Se reemplazará lo siguiente al confirmar.</p>
          <strong>{alcance(copia)}</strong>
          {copia.equipo && <p>{copia.equipo.map(s=>s.name).filter(Boolean).join(" · ")}</p>}
          <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={boton} onClick={restaurar}>Restaurar progreso</button><button type="button" className={boton} onClick={() => setCopia(null)}>Cancelar</button></div>
        </div>}
        {error && <p role="alert" className="mt-4 text-sm text-rose-300">{error}</p>}
        {mensaje && <p role="status" className="mt-4 text-sm text-emerald-300">{mensaje}</p>}
      </div>
    </Modal>}
  </>;
}
