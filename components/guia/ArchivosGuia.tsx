"use client";

import { ArchivosPartida } from "../shared/archivosPartida";
import { alcance, exportarPartida, leerPartida, restaurarPartida } from "./partidaJson";

export function ArchivosGuia({children}: {children: React.ReactNode}) {
  return <ArchivosPartida.Provider value={{
    exportar: (id) => JSON.stringify(exportarPartida(undefined, id)),
    preparar(texto, es, id) {
      const datos = leerPartida(texto, id);
      return {
        equipo: datos.equipo,
        cambio: datos.guia || datos.banco ? {
          alcance: alcance(datos, es),
          aplicar() {
            restaurarPartida(datos, undefined, id);
          },
        } : undefined,
      };
    },
  }}>{children}</ArchivosPartida.Provider>;
}
