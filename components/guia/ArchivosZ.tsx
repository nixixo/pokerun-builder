"use client";

import { ArchivosPartida } from "../shared/archivosPartida";
import { alcance, exportarPartida, leerPartida, restaurarPartida } from "./partidaJson";
import { useStarterChoice, type Starter } from "./useStarterChoice";

export function ArchivosZ({children}: {children: React.ReactNode}) {
  const {setInicial} = useStarterChoice();
  return <ArchivosPartida.Provider value={{
    exportar: () => JSON.stringify(exportarPartida()),
    preparar(texto, es) {
      const datos = leerPartida(texto);
      return {
        equipo: datos.equipo,
        cambio: datos.guia || datos.banco ? {
          alcance: alcance(datos, es),
          aplicar() {
            restaurarPartida(datos);
            if (datos.guia) setInicial((datos.guia.progreso.inicial || null) as Starter | null);
          },
        } : undefined,
      };
    },
  }}>{children}</ArchivosPartida.Provider>;
}
