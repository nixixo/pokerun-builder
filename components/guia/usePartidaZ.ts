import { useMemo } from "react";
import { codecJson, codecTexto, usePreferenciaLocal } from "@/components/shared/preferenciaLocal";
import { useCapturasNuzlocke } from "./capturasNuzlocke";
import { useZonesData } from "./useZonesData";
import { useZoneProgress } from "./useZoneProgress";
import { resolverLugares } from "./lugares";
import { ajustarF3 } from "./regenteF3";

const dificultadCodec = codecTexto(["0", "1", "2"] as const);
const historialCodec = codecJson<string[]>(v =>
  Array.isArray(v) ? v.filter(x => typeof x === "string") : null);
const vacio: string[] = [];

export function usePartidaZ() {
  const { zones: base, loading, error } = useZonesData();
  const [nivel, setNivel] = usePreferenciaLocal("guia:f3:v1", "0", dificultadCodec);
  const [historial, guardar] = usePreferenciaLocal("guia:capturas:v1", vacio, historialCodec);
  const nuzlocke = useCapturasNuzlocke();
  const visitas = useZoneProgress();
  const zones = useMemo(() => ajustarF3(base, nivel), [base, nivel]);
  const localidades = useMemo(() => resolverLugares(zones), [zones]);
  const ultima = useMemo(() => {
    // El orden de inserción incluye los regresos a zonas anteriores.
    const indices = new Map(zones.map((z, i) => [z.id, i]));
    for (const id of [...visitas.visited].reverse()) {
      const indice = indices.get(id);
      if (indice !== undefined) return indice;
    }
    return -1;
  }, [zones, visitas.visited]);

  return { zones, loading, error, nivel, setNivel, historial, guardar, nuzlocke, visitas, localidades, ultima };
}

export type Partida = ReturnType<typeof usePartidaZ>;
