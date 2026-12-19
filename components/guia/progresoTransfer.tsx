import { useRef, useState } from "react";
import { Download, Upload, Save, X } from "lucide-react";
import { Modal } from "../shared/Modal";
import { almacenLocal } from "../shared/almacenLocal";
import { exportarProgreso, importarProgreso, leerCopiaProgreso, MAX_COPIA_BYTES, type CopiaProgreso } from "./progresoJson";
import { useStarterChoice, type Starter } from "./useStarterChoice";

const boton = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200 transition hover:border-sky-500 hover:text-sky-300 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:opacity-50";

export function ProgresoTransfer() {
  const [abierto, setAbierto] = useState(false);
  const [copia, setCopia] = useState<CopiaProgreso | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [leyendo, setLeyendo] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { setInicial } = useStarterChoice();
  function cerrar() { setAbierto(false); setCopia(null); setError(""); setMensaje(""); }
  function descargar() {
    setError("");
    try {
      const copia = exportarProgreso();
      const url = URL.createObjectURL(new Blob([JSON.stringify(copia, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url; link.download = `pokerun-guia-progreso-${copia.fecha.slice(0, 10)}.json`;
      link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMensaje("Copia de progreso exportada.");
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo exportar el progreso."); }
  }
  async function seleccionar(file?: File) {
    setCopia(null); setError(""); setMensaje("");
    if (!file) return;
    setLeyendo(true);
    try {
      if (file.size > MAX_COPIA_BYTES) throw new Error("El archivo supera los 2 MB.");
      setCopia(leerCopiaProgreso(await file.text()));
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo leer el archivo."); }
    finally { setLeyendo(false); }
  }
  function restaurar() {
    if (!copia) return;
    try {
      importarProgreso(copia);
      setInicial((copia.progreso.inicial || null) as Starter | null);
      setCopia(null);
      setMensaje(almacenLocal.hayPendientes() ? "Progreso restaurado en esta sesión. El navegador aún no pudo guardarlo; conserva tu copia JSON." : "Progreso importado y guardado en este navegador.");
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo importar el progreso."); }
  }
  return <>
    <button type="button" className={`${boton} rounded-full text-xs`} onClick={() => setAbierto(true)}><Save className="size-4" />Progreso</button>
    {abierto && <Modal label="Guardar o restaurar progreso" onClose={cerrar} className="flex items-center justify-center bg-slate-950/80 p-4">
      <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3"><h2 className="text-lg font-bold text-slate-100">Progreso de la Guía</h2><button type="button" className={boton} onClick={cerrar} aria-label="Cerrar"><X className="size-4" /></button></div>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">Guarda tus zonas visitadas, MTs, páginas, habitantes, nidos, pendientes y capturas Nuzlocke, junto con tu inicial y las preferencias de la Guía.</p>
        <p className="mt-2 text-xs text-slate-400">El equipo del Builder se exporta por separado desde el Builder.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className={boton} onClick={descargar}><Download className="size-4" />Exportar JSON</button>
          <button type="button" className={boton} disabled={leyendo} onClick={() => input.current?.click()}><Upload className="size-4" />{leyendo ? "Leyendo…" : "Importar JSON"}</button>
          <input ref={input} type="file" accept=".json,application/json" aria-label="Archivo de progreso" className="hidden" onChange={(event) => { void seleccionar(event.target.files?.[0]); event.target.value = ""; }} />
        </div>
        {copia && <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">
          <p>Copia del {new Date(copia.fecha).toLocaleString("es-CL")}.</p>
          <p className="mt-2">Al restaurarla se sustituirá todo el progreso actual de la Guía. Puedes exportarlo antes para conservarlo.</p>
          <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={boton} onClick={restaurar}>Restaurar progreso</button><button type="button" className={boton} onClick={() => setCopia(null)}>Cancelar</button></div>
        </div>}
        {error && <p role="alert" className="mt-4 text-sm text-rose-300">{error}</p>}
        {mensaje && <p role="status" className="mt-4 text-sm text-emerald-300">{mensaje}</p>}
      </div>
    </Modal>}
  </>;
}
