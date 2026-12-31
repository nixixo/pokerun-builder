import { useGuideGame } from "@/games/context";
import { botonGuia as boton, herramienta } from "./Interfaz";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Images, Trash2, Download, Smartphone, WifiOff, X } from "lucide-react";
import { Modal } from "../shared/Modal";
import { imagenesGuia } from "./offlineImages";

type Estado = { ready: boolean; version?: string; images?: number; totalImages?: number };
type Avance = { done: number; total: number; failed?: number };
type Instalacion = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };


function pedir(worker: ServiceWorker, command: string, onProgress?: (value: Avance) => void, urls?: string[]): Promise<Estado> {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    // Si el sistema mata una descarga en segundo plano, permite reintentar.
    let timeout: ReturnType<typeof setTimeout>;
    const terminar = () => { clearTimeout(timeout); channel.port1.close(); };
    const renovar = () => { clearTimeout(timeout); timeout = setTimeout(() => { terminar(); reject(new Error("La descarga se interrumpió. Mantén la Guía abierta y vuelve a intentarlo.")); }, 60000); };
    channel.port1.onmessage = ({ data }) => {
      renovar();
      if (data.type === "progress") onProgress?.(data);
      else if (data.type === "done") { terminar(); resolve(data.result); }
      else if (data.type === "error") { terminar(); reject(new Error(data.message)); }
    };
    renovar();
    worker.postMessage({ command, urls }, [channel.port2]);
  });
}

export function OfflineGuia() {
  const { id, guide, guideHref } = useGuideGame();
  const legacy = guideHref === "/guia";
  const prefix = legacy ? "/guia" : "/offline-" + id;
  const scope = legacy ? "/" : "/j/" + id + "/";
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState<Estado>({ ready: false });
  const [latest, setLatest] = useState<{ version: string; bytes: number } | null>(null);
  const [preparado, setPreparado] = useState(false);
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);
  const [avance, setAvance] = useState<Avance | null>(null);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [recargar, setRecargar] = useState(false);
  const [install, setInstall] = useState<Instalacion | null>(null);
  const [instalada, setInstalada] = useState(false);
  const [ayuda, setAyuda] = useState<"ios" | "firefox" | "android" | "escritorio" | null>(null);

  async function instalar() {
    if (install) {
      setInstall(null);
      setAyuda(null);
      try {
        await install.prompt();
        const choice = await install.userChoice;
        if (choice.outcome === "accepted") setInstalada(true);
        return;
      } catch {
        // El navegador puede retirar la oferta antes del clic.
      }
    }
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(navigator.userAgent);
    const firefox = android && /Firefox\//i.test(navigator.userAgent);
    setAyuda(ios ? "ios" : firefox ? "firefox" : android ? "android" : "escritorio");
  }

  const worker = useRef<ServiceWorker | null>(null);

  useEffect(() => {
    let alive = true;
    const conexion = () => setOnline(navigator.onLine);
    const instalable = (event: Event) => { event.preventDefault(); setInstall(event as Instalacion); };
    const instaladaAhora = () => { setInstalada(true); setInstall(null); setAyuda(null); };
    const standalone = window.matchMedia("(display-mode: standalone)");
    const comprobar = () => {
      if (standalone.matches || (navigator as Navigator & { standalone?: boolean }).standalone) instaladaAhora();
    };
    comprobar();
    standalone.addEventListener("change", comprobar);
    window.addEventListener("appinstalled", instaladaAhora);
    conexion();
    window.addEventListener("online", conexion);
    window.addEventListener("offline", conexion);
    window.addEventListener("beforeinstallprompt", instalable);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator && window.isSecureContext) {
      void (async () => {
        const registered = await navigator.serviceWorker.register(prefix + "-sw.js", { scope, updateViaCache: "none" });
        const installing = registered.installing ?? registered.waiting;
        if (installing && installing.state !== "activated") await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => { installing.removeEventListener("statechange", changed); reject(new Error("No se pudo activar la descarga.")); }, 20000);
          function changed() {
            if (installing!.state === "activated" || installing!.state === "redundant") {
              clearTimeout(timeout); installing!.removeEventListener("statechange", changed); resolve();
            }
          }
          installing.addEventListener("statechange", changed);
          changed();
        });
        const registration = registered;
        if (!alive || !registration.active) return;
        worker.current = registration.active;
        const result = await pedir(registration.active, "status");
        if (alive) { setEstado(result); setPreparado(true); }
      })().catch(() => { if (alive) setError("No se pudo preparar el modo sin conexión. Recarga con conexión para reintentarlo."); });
      void fetch(prefix + "-offline.json", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((value) => { if (alive) setLatest(value); }).catch(() => {});
    }
    return () => {
      alive = false;
      standalone.removeEventListener("change", comprobar);
      window.removeEventListener("appinstalled", instaladaAhora);
      window.removeEventListener("online", conexion);
      window.removeEventListener("offline", conexion);
      window.removeEventListener("beforeinstallprompt", instalable);
    };
  }, [prefix, scope]);

  async function ejecutar(command: "download" | "images" | "remove") {
    if (!worker.current) return;
    setBusy(true); setError(""); setMensaje(""); setAvance(null);
    try {
      worker.current = (await navigator.serviceWorker.getRegistration(scope))?.active ?? worker.current;
      if (command === "download") {
        // Es una petición; el navegador puede denegar almacenamiento persistente.
        void navigator.storage?.persist?.().catch(() => false);
      }
      const urls = command === "images" ? await imagenesGuia(id) : undefined;
      const result = await pedir(worker.current, command, setAvance, urls);
      setEstado(result);
      if (command === "download") { setMensaje(!guide.map ? "Guía descargada." : "Guía y mapa descargados. Ya puedes abrirlos sin internet."); setRecargar(true); }
      else if (command === "images") setMensaje(result.images === result.totalImages ? "Imágenes descargadas para usar sin conexión." : `Se guardaron ${result.images} de ${result.totalImages} imágenes. Puedes reintentar las que faltan.`);
      else { setMensaje("Descarga eliminada. Tu progreso se conserva."); setRecargar(false); }
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo completar la descarga."); }
    finally { setBusy(false); setAvance(null); }
  }
  const actualizacion = estado.ready && latest && estado.version !== latest.version;
  const accion = instalada
    ? <span className="flex items-center justify-center text-center text-xs text-emerald-300">✓ App instalada</span>
    : <button type="button" onClick={() => void instalar()} className={`${herramienta} border-sky-700! bg-sky-950! text-sky-200!`}>
        <Smartphone aria-hidden="true" className="size-4" />Instalar app
      </button>;
  return <>
    {legacy && accion}
    <button type="button" className={herramienta} onClick={() => setAbierto(true)}><span className="relative"><WifiOff className="size-4" />{estado.ready && <span className="absolute -right-1 -top-1 size-2 rounded-full bg-emerald-400 ring-2 ring-slate-900" aria-hidden="true" title="Descargada"/>}</span><span className="whitespace-nowrap">Sin conexión</span></button>
    {abierto && <Modal label="Guía sin conexión" onClose={() => { if (!busy) setAbierto(false); }} className="flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-sm sm:p-4">
      <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 p-3 shadow-xl sm:p-5">
        <div className="flex items-start justify-between gap-3"><h2 className="text-lg font-bold text-slate-100">Guía sin conexión</h2><button type="button" className={boton} disabled={busy} onClick={() => setAbierto(false)} aria-label="Cerrar"><X className="size-4" /></button></div>
        <section className="mt-4 rounded-2xl border border-sky-800/70 bg-gradient-to-br from-sky-950 to-slate-900 p-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-400/15 text-sky-300"><BookOpen className="size-5"/></span>
            <div><h3 className="text-sm font-bold text-white">{guide.map ? "Guía y mapa" : "Guía"}</h3>
              <p className={estado.ready ? "text-xs text-emerald-300" : "text-xs text-slate-300"}>{estado.ready ? (guide.map ? "Guía y mapa disponibles sin conexión ✓" : "Guía disponible sin conexión ✓") : "Incluye búsqueda y progreso sin internet."}</p>
            </div>
          </div>
          {!online && <p className="mt-2 text-sm text-amber-200">{estado.ready ? "Estás usando tu copia sin conexión." : "Necesitas conexión para la primera descarga."}</p>}
          {actualizacion && <p className="mt-2 text-sm text-sky-300">Hay una actualización disponible. Se conservará tu progreso.</p>}
          {process.env.NODE_ENV !== "production" && <p className="mt-2 text-sm text-amber-200">El modo sin conexión se habilita en la versión de producción.</p>}
          <button type="button" className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-300 px-2 text-sm font-bold text-slate-950 hover:bg-sky-200 disabled:opacity-60" disabled={!preparado || !online || busy} onClick={() => void ejecutar("download")}><Download className="size-4" />{estado.ready ? "Actualizar descarga" : "Descargar Guía"}{latest && ` · ${(latest.bytes / 1024 / 1024).toFixed(1)} MB`}</button>
        </section>
        {estado.ready && guide.spritePrefix && <section className="mt-3 rounded-2xl border border-slate-700 bg-slate-900 p-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-400/15 text-violet-300"><Images className="size-5"/></span>
            <div><h3 className="text-sm font-bold text-white">Imágenes <span className="text-xs font-normal text-slate-400">· Opcional</span></h3>
              <p className="text-xs text-slate-300">Pokémon, objetos y entrenadores</p>
              <p className="text-xs text-violet-200">{estado.images ?? 0}{estado.totalImages ? ` de ${estado.totalImages}` : ""} guardadas</p>
            </div>
          </div>
          <button type="button" className={`${boton} mt-3 w-full bg-slate-800`} disabled={!online || busy} onClick={() => void ejecutar("images")}>Descargar / reintentar imágenes</button>
        </section>}
        {busy && <div className="mt-4" role="status"><p className="text-sm text-sky-300">{avance ? `Descargando ${avance.done} de ${avance.total}…` : "Preparando descarga…"}</p><p className="text-xs text-slate-300">Mantén abierta esta ventana.</p><progress aria-label="Descarga de la Guía" className="mt-2 h-2 w-full accent-sky-400" value={avance?.done ?? 0} max={avance?.total || 1} /></div>}
        {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
        {mensaje && <p role="status" className="mt-3 text-sm text-emerald-300">{mensaje}</p>}
        {recargar && <button type="button" disabled={busy} className={`${boton} mt-3`} onClick={() => window.location.reload()}>Abrir versión descargada</button>}
        <div className="mt-5 border-t border-slate-700 pt-4 text-sm text-slate-300">
          {legacy && accion}
          <p className="mt-2 text-xs leading-relaxed text-slate-400">La copia se guarda en este navegador. Respalda tu partida en Progreso → Exportar JSON.</p>
          {estado.ready && <button type="button" className="mt-2 inline-flex min-h-11 items-center gap-2 text-xs text-rose-300" disabled={busy} onClick={() => void ejecutar("remove")}><Trash2 className="size-4"/>Eliminar descarga</button>}
        </div>
      </div>
    </Modal>}
    {ayuda && <Modal label="Instalar PokéRun" onClose={() => setAyuda(null)} className="flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-sm sm:p-4">
      <div className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 p-5 text-slate-200 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Instalar PokéRun</h2>
          <button type="button" className={boton} aria-label="Cerrar" onClick={() => setAyuda(null)}><X className="size-4" /></button>
        </div>
        <p className="my-3 text-sm text-sky-200">Abre la guía desde su propio icono en la pantalla de inicio.</p>
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed marker:text-sky-300">
          {ayuda === "ios" ? <>
            <li>Abre esta página en <strong>Safari</strong> y toca <strong>Compartir</strong> (el cuadrado con la flecha hacia arriba).</li>
            <li>Desliza el menú y elige <strong>Añadir a pantalla de inicio</strong>.</li>
            <li>Activa <strong>Abrir como app web</strong> si aparece y pulsa <strong>Añadir</strong>.</li>
          </> : ayuda === "firefox" ? <>
            <li>En <strong>Firefox para Android</strong>, toca los tres puntos <strong>⋮</strong> junto a la barra de direcciones.</li>
            <li>Elige <strong>Instalar</strong>. Si no aparece, despliega <strong>Más</strong> y busca <strong>Añadir a la pantalla de inicio</strong>.</li>
            <li>En el panel de Android, toca <strong>Añadir automáticamente</strong> o arrastra el icono al lugar que prefieras.</li>
          </> : ayuda === "android" ? <>
            <li>Abre esta página en <strong>Chrome</strong>, fuera del modo incógnito.</li>
            <li>Toca <strong>⋮</strong> y elige <strong>Añadir a pantalla de inicio</strong> o <strong>Instalar aplicación</strong>.</li>
            <li>Selecciona <strong>Instalar</strong> y confirma.</li>
          </> : <>
            <li>Abre esta página en Chrome o Edge y busca el icono de instalación en la barra de direcciones.</li>
            <li>Selecciona <strong>Instalar</strong>. En Safari para Mac, usa <strong>Archivo → Añadir al Dock</strong>.</li>
          </>}
        </ol>
        {ayuda === "firefox" && <p className="mt-4 rounded-xl bg-sky-950/50 p-3 text-sm text-sky-100">Firefox solo permite iniciar la instalación desde su menú. «Añadir a accesos directos» guarda la página dentro de Firefox.</p>}
        {install && <div className="mt-4">{legacy && accion}</div>}
        <p className="mt-4 border-t border-slate-700 pt-3 text-sm text-slate-400">Si ya tienes el icono de PokéRun, ábrelo. Para consultar la guía sin internet, entra en <strong>Sin conexión → Descargar Guía</strong> desde la app.</p>
      </div>
    </Modal>}
  </>;
}
