import { useState } from "react";
import type { Lang, Slot } from "../team-builder/types";
import { useObjetosEquipables } from "./combate/objetos";
import { useAbilityDescriptions } from "@/components/shared/combate/useAbilityDescriptions";
import { habilidadActiva, opcionesHabilidad } from "./equipamiento";
import { clave } from "./normalizar";
import { useFichaCombate } from "./useFichaCombate";
import { Modal } from "./Modal";

export function EquipoCombate({ slot: guardado, index, update, lang = "es" }: {
  slot: Slot; index: number; lang?: Lang;
  update: (patch: Pick<Slot,"heldItem" | "activeAbility">) => void;
}) {
  const ficha = useFichaCombate();
  const slot = ficha(guardado);
  const es = lang === "es";
  const [busqueda, buscar] = useState<string | null>(null);
  const objetos = useObjetosEquipables();
  const opciones = opcionesHabilidad(slot);
  const activa = habilidadActiva(slot);
  const { getAbilityDescription } = useAbilityDescriptions();
  const objeto = objetos.find(it => it.name === slot.heldItem);
  const nombre = slot.name + " · " + (index + 1);
  const habilidad = es ? "Habilidad activa" : "Active ability";
  const etiqueta = es ? "Objeto equipado" : "Held item";
  const ninguno = es ? "Sin objeto" : "No item";
  function elegir(heldItem: string | null) {
    update({ heldItem });
    buscar(null);
  }
  return <div className="grid w-full min-w-0 grid-cols-2 gap-2 text-xs text-slate-300">
    <label className="min-w-0">{habilidad}
      <select aria-label={habilidad + " · " + nombre} value={activa ?? ""} disabled={opciones.length < 2}
        onChange={e => update({ activeAbility: e.target.value || null })}
        className="mt-1 block min-h-11 w-full truncate rounded-lg border border-slate-600 bg-slate-950 px-1 text-sm text-sky-100">
        {opciones.length !== 1 && <option value="">{opciones.length ? (es ? "Elegir" : "Choose") : "—"}</option>}
        {opciones.map(a => <option key={a} value={a}>{a}{a === slot.hiddenAbility ? (es ? " (oculta)" : " (hidden)") : ""}</option>)}
      </select>
    </label>
    <div className="min-w-0">{etiqueta}
      <button type="button" aria-label={etiqueta + " · " + nombre} onClick={() => buscar("")}
        className="mt-1 flex min-h-11 w-full items-center gap-1 rounded-lg border border-slate-600 bg-slate-950 px-2 text-sm text-sky-100">
        {objeto?.sprite && <img src={objeto.sprite} alt="" className="size-6" onError={e => e.currentTarget.hidden = true} key={objeto.name}/>}
        <span className="truncate">{slot.heldItem || ninguno}</span>
      </button>
    </div>
    {(activa || objeto) && <details className="col-span-full">
      <summary className="cursor-pointer py-1 text-sky-300">{es ? "Ver efectos" : "View effects"}</summary>
      {activa && <p className="mb-1"><strong>{activa}</strong> · {getAbilityDescription(activa) ?? "—"}</p>}
      {objeto && <p><strong>{objeto.name}</strong> · {objeto.description}</p>}
    </details>}
    {busqueda !== null && <Modal label={etiqueta} onClose={() => buscar(null)} className="flex items-center justify-center bg-slate-950/80 p-3">
      <div className="flex max-h-[85dvh] w-full max-w-md flex-col rounded-2xl border border-slate-700 bg-slate-900 p-4 text-sm text-slate-100">
        <div className="flex items-center justify-between gap-2"><strong>{nombre}</strong>
          <button type="button" className="p-3 text-sky-300" onClick={() => buscar(null)}>{es ? "Cerrar" : "Close"}</button>
        </div>
        <input type="search" aria-label={es ? "Buscar objeto" : "Search items"} placeholder={es ? "Nombre o efecto…" : "Name or effect…"}
          value={busqueda} onChange={e => buscar(e.target.value)} className="rounded-lg bg-slate-950 p-3 text-base" />
        <button type="button" className="min-h-11 text-left text-amber-200" onClick={() => elegir(null)}>{ninguno}</button>
        <div className="overflow-y-auto overscroll-contain">
          {objetos.filter(it => clave(it.name + " " + it.description).includes(clave(busqueda))).map(it =>
            <button key={it.id} type="button" aria-label={it.name} aria-pressed={slot.heldItem === it.name}
              className="flex w-full items-center gap-2 border-t border-slate-700 p-2 text-left hover:bg-slate-800 aria-pressed:bg-sky-950"
              onClick={() => elegir(it.name)}>
              {it.sprite && <img loading="lazy" src={it.sprite} alt="" className="size-8" onError={e => e.currentTarget.hidden = true} />}
              <span><strong>{it.name}</strong><span className="block text-xs text-slate-300">{it.description}</span></span>
            </button>)}
          <p className="hidden py-4 only:block">{es ? "No hay coincidencias." : "No matches."}</p>
        </div>
      </div>
    </Modal>}
  </div>;
}
