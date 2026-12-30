import { Desplegable, panelGuia, tarjetaGuia } from "./Interfaz";
import { EstadoVacio } from "../shared/EstadoVacio";
import { Bookmark, Disc, Leaf, MapPin, Package, Sparkles, Gift, FlaskConical, UserPlus, Swords, StickyNote, Repeat } from "lucide-react";
import { useItemSprites } from "./useItemSprites";
import { ZoneSpriteImg } from "./zoneSpriteImage";
import { IconoTarjetaObjeto } from "./zona/iconoTarjetaObjeto";
import { nombreZona } from "./formato";
import { REQUISITO_LABEL } from "./requisitos";
import type { AccionesPendientes, Pendiente } from "./usePendientes";

const iconos = {
  MT:Disc, Nido:Sparkles, Página:FlaskConical, Habitante:UserPlus, Regalo:Gift,
  Zona:MapPin, Entrenador:Swords, Combate:Swords, Nota:StickyNote, Intercambio:Repeat,
  Conversión:Repeat, "Le Prodige":Repeat, Inicial:Leaf, Encuentro:Leaf, Objeto:Package,
};

export function BotonPendiente({ entry, actions }: { entry: Pendiente; actions: AccionesPendientes }) {
  const saved = actions.isPending(entry.id);
  return (
    <button
      type="button"
      title={saved ? "Quitar de pendientes" : "Guardar pendiente"}
      aria-pressed={saved}
      aria-label={`Guardar pendiente: ${entry.nombre}`}
      onClick={() => actions.toggle(entry)}
      className={`shrink-0 inline-flex size-10 items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-xs ${
        saved ? "border-amber-500/40 bg-amber-500/10 text-amber-300" : "border-slate-700 text-slate-300 hover:border-amber-500/40"
      }`}
    >
      <Bookmark size={16} aria-hidden="true" fill={saved ? "currentColor" : "none"} />
      <span className="sr-only">{saved ? "Guardado" : "Guardar pendiente"}</span>
    </button>
  );
}

export function ListaPendientes({ entries, onNavigate, onRemove, getSpriteUrl }: {
  entries: Pendiente[];
  onNavigate: (zoneId: string, tipo?: Pendiente["tipo"]) => void;
  onRemove: (id: string) => void;
  getSpriteUrl: (species: string) => string | null;
}) {
  const { getItemSpriteUrl } = useItemSprites();
  return (
    <details className={panelGuia}>
      <Desplegable principal>
        <Bookmark size={16} className="text-amber-300" aria-hidden="true" />
        Pendientes <span className="rounded-md bg-amber-400/10 px-1.5 text-xs tabular-nums text-amber-200">({entries.length})</span>
      </Desplegable>
      {entries.length === 0 ? (
        <EstadoVacio titulo="Sin pendientes" detalle="Usa el marcador de la guía para guardar algo para después."/>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-2 border-t border-slate-700/50 p-3">
          {entries.map((entry) => {
            const Icono=iconos[entry.tipo];
            const encounterSprite = entry.tipo === "Encuentro" ? getSpriteUrl(entry.nombre) : null;
            return (
              <li key={entry.id} className={`${tarjetaGuia} flex gap-3 hover:border-amber-500/30`}>
                {entry.tipo === "Encuentro" ? (
                  <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 ring-1 ring-emerald-500/20">
                    {encounterSprite ? (
                      <ZoneSpriteImg rawUrl={encounterSprite} alt="" className="h-7 w-7 object-contain [image-rendering:pixelated]" />
                    ) : <Leaf className="h-4 w-4 text-emerald-400" />}
                  </span>
                ) : (
                  <IconoTarjetaObjeto
                    sprite={entry.tipo==="MT" || entry.tipo==="Objeto" ? getItemSpriteUrl(entry.nombre.split(" · ")[0]) : null}
                    fallback={<Icono className="size-4 text-amber-300"/>}
                  />
                )}
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold leading-snug">{entry.nombre}</p>
                    <p className="text-xs text-slate-400">{entry.tipo} · {nombreZona(entry.zonaNombre)}</p>
                    {entry.detalle && <p className="break-words text-[13px] leading-relaxed text-slate-300">{entry.detalle}</p>}
                    {entry.requisitos.length > 0 && (
                      <p className="text-xs text-amber-200">Requiere {entry.requisitos.map((r) => REQUISITO_LABEL[r]).join(", ")}</p>
                    )}
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2 pt-2">
                    <button type="button" onClick={() => onNavigate(entry.zonaId, entry.tipo)} aria-label={`Ir a la zona de ${entry.nombre}`}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-2 text-xs text-sky-200 hover:border-sky-400">
                      <MapPin size={14} aria-hidden="true" /> Ir a la zona
                    </button>
                    <button type="button" onClick={() => onRemove(entry.id)} aria-label={`Marcar como hecho: ${entry.nombre}`}
                      className="min-h-10 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 text-xs text-emerald-200 hover:border-emerald-400">
                      Marcar como hecho
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </details>
  );
}
