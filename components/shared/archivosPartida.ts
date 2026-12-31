import { createContext } from "react";
import type { Slot } from "../team-builder/types";

export const MAX_COPIA_BYTES = 2 * 1024 * 1024;

export const ArchivosPartida = createContext<{
  exportar: (id: string) => string;
  preparar: (texto: string, es: boolean, id: string) => {
    equipo?: Slot[];
    cambio?: { alcance: string; aplicar: () => void };
  };
} | null>(null);

export function descargarJson(texto: string, nombre: string) {
  const url = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nombre;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
