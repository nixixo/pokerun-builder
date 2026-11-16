import { Checkbox, Switch } from "@/components/shared/booleanControls";
import { Check, ChevronDown, MapPin, Target } from "lucide-react";
import { useId, useState } from "react";
import { codecBooleano, codecJson, usePreferenciaLocal } from "@/components/shared/preferenciaLocal";
import type { Lugar } from "./lugares";
import type { Zone } from "./types";
import styles from "./capturasNuzlocke.module.css";

type Resultado = "capturado" | "perdido";
type Registro = [clave: string, resultado: Resultado];

const ESTILOS_ESTADO = {
  pendiente: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  capturado: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  perdido: "border-rose-400/30 bg-rose-400/10 text-rose-200",
};

const REGISTRO_VACIO: Registro[] = [];
const codecRegistro = codecJson<Registro[]>((value) => Array.isArray(value)
  ? value.filter((entry): entry is Registro => Array.isArray(entry) &&
    typeof entry[0] === "string" && (entry[1] === "capturado" || entry[1] === "perdido"))
  : null);

export function useCapturasNuzlocke() {
  const [activo, setActivo] = usePreferenciaLocal("guia:nuzlocke:activo:v1", false, codecBooleano);
  const [registro, setRegistro] = usePreferenciaLocal("guia:nuzlocke:capturas:v1", REGISTRO_VACIO, codecRegistro);
  return { activo, setActivo, estados: new Map(registro), setRegistro };
}

export function CapturasNuzlocke({ lugares, zonas, onNavigate, progreso }: {
  lugares: Lugar[];
  zonas: Zone[];
  onNavigate: (index: number) => void;
  progreso: ReturnType<typeof useCapturasNuzlocke>;
}) {
  const { activo, setActivo, estados, setRegistro } = progreso;
  const [plegado, setPlegado] = usePreferenciaLocal("guia:nuzlocke:plegado:v1", false, codecBooleano);
  const [verTodas, setVerTodas] = useState(false);
  const panelId = useId();
  const capturables = activo
    ? lugares.filter(({ entradas }) => entradas.some((index) => zonas[index].pokemon_salvajes.length > 0))
    : [];
  const pendientes = capturables.filter(({ clave }) => !estados.has(clave));
  const visibles = verTodas ? capturables : pendientes;

  return (
    <section aria-label="Capturas Nuzlocke" className="mb-4 rounded-xl border border-slate-700/60 bg-slate-900/70">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <Target size={16} aria-hidden="true" className="text-emerald-300" />
          Capturas Nuzlocke
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Switch checked={activo} onChange={setActivo} className="text-sm text-slate-200">
            Modo Nuzlocke
          </Switch>
          {activo && (
            <button type="button" aria-expanded={!plegado} aria-controls={panelId}
              onClick={() => setPlegado((anterior) => !anterior)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/40 px-2.5 text-xs font-medium text-slate-200 hover:border-slate-500 focus-visible:outline-2 focus-visible:outline-emerald-300">
              {plegado ? "Desplegar" : "Plegar"}
              <ChevronDown size={14} aria-hidden="true" className={plegado ? "" : "rotate-180"} />
            </button>
          )}
        </div>
      </div>
      {activo && (
        <div id={panelId} hidden={plegado} className="border-t border-slate-700/50 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p aria-live="polite" className="text-sm tabular-nums text-slate-200">
              {pendientes.length} de {capturables.length} localidades pendientes
            </p>
            <Checkbox checked={verTodas} onChange={setVerTodas} className="text-sm text-slate-300">
              Mostrar también las resueltas
            </Checkbox>
          </div>
          <p className="mb-3 text-xs text-slate-400">Una captura por localidad con Pokémon salvajes registrados. Las visitas repetidas comparten progreso.</p>
          {visibles.length === 0 ? (
            <p className="text-sm text-slate-300">No quedan capturas pendientes.</p>
          ) : (
            <ul className="grid max-h-80 grid-cols-1 content-start gap-2 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {visibles.map(({ clave, principal, nombre }) => {
                const estado = estados.get(clave) ?? "pendiente";
                return (
                  <li key={clave} className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 rounded-lg border border-slate-700/60 bg-slate-950/40 px-2">
                    <button type="button" onClick={() => onNavigate(principal)} className="flex min-h-10 min-w-0 flex-1 items-center gap-1.5 text-left text-sm text-sky-200 hover:text-sky-100">
                      <MapPin size={14} aria-hidden="true" className="shrink-0" />
                      <span className="min-w-0 break-words">{nombre}</span>
                    </button>
                    <div className={`relative my-1 shrink-0 rounded-full border ${ESTILOS_ESTADO[estado]}`}>
                      <span aria-hidden="true" className="pointer-events-none absolute left-2 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-current" />
                      <ChevronDown size={13} aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                      <select
                        aria-label={`Estado de captura en ${nombre}`}
                        className={`${styles.estado} min-h-8 cursor-pointer appearance-none rounded-full bg-transparent pl-5 pr-7 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-current`}
                        value={estado}
                        onChange={(event) => {
                          const resultado = event.target.value;
                          setRegistro((previo) => {
                            const restantes = previo.filter(([id]) => id !== clave);
                            return resultado === "capturado" || resultado === "perdido"
                              ? [...restantes, [clave, resultado]]
                              : restantes;
                          });
                        }}
                      >
                          <option value="pendiente">Pendiente</option>
                          <option value="capturado">Capturado</option>
                          <option value="perdido">Perdido</option>
                      </select>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {pendientes.length === 0 && capturables.length > 0 && verTodas && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-emerald-300"><Check size={14} aria-hidden="true" /> Registro completo</p>
          )}
        </div>
      )}
    </section>
  );
}
