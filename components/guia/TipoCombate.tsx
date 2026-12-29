import type { PokeType } from "@/components/shared/combate/typeChart";
import { TYPE_COLORS } from "./typeColors";

export const TYPE_LABEL_ES: Record<PokeType, string> = {
  normal: "Normal", fire: "Fuego", water: "Agua", electric: "Eléctrico",
  grass: "Planta", ice: "Hielo", fighting: "Lucha", poison: "Veneno",
  ground: "Tierra", flying: "Volador", psychic: "Psíquico", bug: "Bicho",
  rock: "Roca", ghost: "Fantasma", dragon: "Dragón", dark: "Siniestro",
  steel: "Acero", fairy: "Hada",
};

/**
 * `destacado` marca los tipos con los que este candidato explota una debilidad
 * compartida del rival. La tarjeta muestra TODOS sus tipos, así que sin esta
 * distinción se perdería el motivo por el que está recomendado.
 */
export function TypeBadge({ type, destacado = false }: { type: PokeType; destacado?: boolean }) {
  const color = TYPE_COLORS[type];
  return (
    <span
      className="rounded-full px-2 py-0.5 text-[12px] font-bold uppercase tracking-wide"
      style={{
        backgroundColor: destacado ? `${color}1a` : `${color}18`,
        color,
        border: `1px solid ${color}${destacado ? "cc" : "40"}`,
      }}
    >
      {TYPE_LABEL_ES[type]}
    </span>
  );
}
