import { avisosProdige } from "./LeProdige";
import { Bookmark, Check } from "lucide-react";
import type { Zone } from "./types";
import type { useItemSprites } from "./useItemSprites";
import type { PorMarcar } from "./filtrosZona";
import { ZoneSpriteImg } from "./zoneSpriteImage";
import { nombreZona, sinSufijoOpcional } from "./formato";

const POR_MARCAR_LABEL: Record<PorMarcar, string> = {
  paginas: "Páginas de alquimia",
  mts: "MTs",
  nidos: "Nidos Alfa",
  habitantes: "Habitantes",
  guardados: "Pendientes guardados",
  captura: "Captura Nuzlocke",
};

export function AvisoPorMarcar({ tipos }: { tipos: readonly PorMarcar[] }) {
  if (tipos.length === 0) return null;
  const detalle = tipos.map((tipo) => POR_MARCAR_LABEL[tipo]).join(", ");
  return (
    <span title={detalle} role="img" aria-label={`Pendientes: ${detalle}`} className="shrink-0 text-amber-300">
      <Bookmark size={16} aria-hidden="true" />
    </span>
  );
}

export function ZoneBadgeDots({ zone, visited, getItemSidebarCategory }: {
  zone: Zone;
  visited: boolean;
  getItemSidebarCategory: ReturnType<typeof useItemSprites>["getItemSidebarCategory"];
}) {
  const categorias = new Set(zone.objetos.map(({ nombre }) => getItemSidebarCategory(nombre)));
  const marcas = [
    { visible: avisosProdige(zone).length > 0, label: "Le Prodige", color: "bg-cyan-300" },
    { visible: zone.entrenadores.some((t) => t.tipo === "importante"), label: "Batalla importante", color: "bg-red-400" },
    { visible: zone.pagina_alquimia?.presente, label: "Página de alquimia", color: "bg-fuchsia-400" },
    { visible: zone.mts.length > 0, label: "MT", color: "bg-sky-400" },
    { visible: zone.nido_alfa, label: "Nido Alfa", color: "bg-orange-400" },
    { visible: zone.habitante_acrilico, label: "Habitante de Pueblo Acrílico", color: "bg-indigo-400" },
    { visible: categorias.has("clave"), label: "Objeto clave", color: "bg-amber-400" },
    { visible: categorias.has("combate"), label: "Objeto de combate", color: "bg-teal-400" },
  ];
  return (
    <span className="flex items-center gap-1 shrink-0">
      {visited && <Check className="h-3.5 w-3.5 text-emerald-400" />}
      {marcas.map(({ visible, label, color }) => visible && (
        <span key={label} role="img" aria-label={label} title={label} className={`size-1.5 rounded-full ${color}`} />
      ))}
    </span>
  );
}

/**
 * El rótulo de una fila de la lista: la cara de lo que se atrapa, si la entrada
 * es un objetivo de captura, y el nombre ya sin el "(Opcional)" — eso lo dice
 * aparte el ChipOpcional, y repetirlo en un nombre truncado se come el sitio de
 * lo que sí distingue una fila de otra.
 *
 * El nombre llega hecho: en Historia es el de la entrada, y en Zonas el del
 * lugar entero, que no es lo mismo.
 */
export function EtiquetaFila({
  nombre,
  zone,
  getSpriteUrl,
}: {
  nombre: string;
  zone: Zone;
  getSpriteUrl: (speciesName: string, spriteBase?: string) => string | null;
}) {
  const primera = zone.capturas?.[0];
  return (
    <>
      {primera && (
        <ZoneSpriteImg
          rawUrl={getSpriteUrl(primera)}
          alt={primera}
          className="h-5 w-5 shrink-0 [image-rendering:pixelated]"
          placeholderClassName="h-3.5 w-3.5 shrink-0 opacity-40"
        />
      )}
      {/* Se vuelve a pasar por nombreZona: "PETROCUEVA (Opcional)" no era del
          todo mayúsculas por culpa del paréntesis, así que se quedaba sin
          formatear. Sin el sufijo ya sí, y sale "Petrocueva". */}
      <span className="truncate">{zone.opcional ? nombreZona(sinSufijoOpcional(nombre)) : nombre}</span>
    </>
  );
}

// Totales conocidos de cada colección: ver components/guia/collectionTotals.ts.

export function CollectionRow({
  icon: Icon,
  label,
  color,
  count,
  total,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  color: string;
  count: number;
  total: number;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((count / total) * 100)) : 0;
  return (
    <div className="flex items-center gap-2">
      <Icon className={`h-3.5 w-3.5 shrink-0 ${color}`} />
      <div className="min-w-0 flex-1">
        <div className="mb-0.5 flex items-center justify-between gap-2">
          <span className="truncate text-sm text-slate-400">{label}</span>
          <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-300">
            {count}/{total}
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-slate-800/80">
          <div className={`h-full rounded-full ${color.replace("text-", "bg-")}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}
