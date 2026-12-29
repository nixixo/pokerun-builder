import { EquipoCombate } from "@/components/shared/EquipoCombate";
import { habilidadActiva } from "@/components/shared/equipamiento";
import { useState } from "react";
import { Z_FORM_SPECIES } from "@/components/team-builder/utils/pokemonDefinitions";
import { claveEspecie } from "@/components/shared/normalizar";
import { EMPTY_SLOT, useTeamStorage } from "@/components/team-builder/hooks/useTeamStorage";
import type { useCapturasNuzlocke } from "./capturasNuzlocke";
import type { Lugar } from "./lugares";
import { datosParaGuia } from "./capturarParaBuilder";
import { useEvolutions } from "./useEvolutions";

function especieEquipo(nombre: string) {
  const base = nombre.replace(/ Z$/, "");
  return claveEspecie(Z_FORM_SPECIES.has(base.toLowerCase()) ? base : nombre);
}

type Ficha = { nombre: string; zona?: string; indice?: number; puesto?: number };

export function EquipoGuia({ historial, guardar, progreso, lugares }: {
  historial: string[];
  guardar: (fn: (prev: string[]) => string[]) => void;
  progreso: ReturnType<typeof useCapturasNuzlocke>;
  lugares: Lugar[];
}) {
  const { team, setTeam } = useTeamStorage("pokemon-z");
  const { pasosDesde } = useEvolutions();
  const [ocupado, bloquear] = useState(false);
  const [error, avisar] = useState("");
  const fichas: Ficha[] = progreso.activo
    ? progreso.registro.flatMap(([zona, estado, nombre]) => estado === "capturado" && nombre ? [{ zona, nombre }] : [])
    : historial.map((nombre, indice) => ({ nombre, indice }));
  // Las capturas antiguas solo tienen especie. Vincular cada puesto una sola vez.
  team.forEach(({ name }, puesto) => {
    if (!name.trim()) return;
    const captura = fichas.find(f => f.puesto === undefined && especieEquipo(f.nombre) === especieEquipo(name));
    if (captura) captura.puesto = puesto;
    else fichas.push({ nombre: name, puesto });
  });
  if (!fichas.length) return null;

  async function cambiar({ nombre, zona, indice, puesto }: Ficha, destino?: string) {
    if (ocupado) return;
    if (!destino && !window.confirm(`¿Descartar a ${nombre}?${puesto !== undefined ? " Saldrá del equipo de Pokémon Z." : ""}${zona ? " La localidad quedará como perdida." : ""}`)) return;
    bloquear(true);
    avisar("");
    try {
      const datos = destino ? await datosParaGuia({ nombre: destino }) : null;
      if (puesto !== undefined) {
        setTeam(actual => {
          if (JSON.stringify(actual[puesto]) !== JSON.stringify(team[puesto])) throw new Error();
          return actual.map((slot, i) => i !== puesto ? slot : datos
            ? { ...slot, ...datos, activeAbility: habilidadActiva({ ...slot, ...datos }), spriteTransform: null }
            : EMPTY_SLOT());
        });
      }
      if (zona) progreso.registrar(zona, datos ? "capturado" : "perdido", datos?.name ?? nombre);
      if (indice !== undefined) guardar(prev => prev.flatMap((n, i) =>
        i !== indice || n !== nombre ? [n] : datos ? [datos.name ?? destino ?? nombre] : []));
    } catch {
      avisar("No se pudo aplicar el cambio. Revisa el equipo y la descarga del catálogo.");
    } finally {
      bloquear(false);
    }
  }

  return <details className="mb-3 rounded-xl border border-slate-700 bg-slate-900 p-3 text-slate-100">
    <summary className="cursor-pointer py-2 font-semibold">Mi equipo y banquillo · {fichas.length}</summary>
    <p className="my-2 text-xs text-slate-300">Los cambios en puestos se aplican al Builder de Pokémon Z. Si hay especies repetidas, comprueba el puesto y la localidad antes de editar.</p>
    {error && <p role="alert" className="text-rose-300">{error}</p>}
    <ul className="grid max-h-80 gap-2 overflow-y-auto md:grid-cols-2">
      {fichas.map((f, i) => <li key={f.zona ?? i} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-950/60 p-2 text-sm">
        <div className="w-full"><strong>{f.nombre}</strong> · {f.puesto === undefined ? "Banquillo" : `Puesto ${f.puesto + 1}`}
          {f.zona && " · " + (lugares.find(l => l.clave === f.zona)?.nombre ?? f.zona)}</div>
        {f.puesto !== undefined && !team[f.puesto].isFake && (
          <EquipoCombate key={f.nombre} slot={team[f.puesto]} index={f.puesto}
            update={patch => setTeam(prev => prev.map((s,j) =>
              j === f.puesto && s.name === team[j].name ? { ...s, ...patch } : s))} />
        )}
        {pasosDesde(f.nombre).map(p => <button key={p.a} disabled={ocupado} onClick={() => cambiar(f, p.a)}
          className="min-h-11 rounded-lg bg-sky-900 px-3 text-sky-100">Evolucionar a {p.a} · {p.nivel ? `Nv. ${p.nivel}` : p.metodo}</button>)}
        <button disabled={ocupado} onClick={() => cambiar(f)} className="min-h-11 rounded-lg bg-rose-950 px-3 text-rose-200">Descartar</button>
      </li>)}
    </ul>
  </details>;
}
