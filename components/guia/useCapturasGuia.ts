import { useGameId } from "@/games/context";
import { useRef, useState } from "react";
import type { WildPokemon } from "./types";
import type { Partida } from "./usePartidaGuia";
import { capturarParaBuilder } from "./capturarParaBuilder";

export function useCapturasGuia({ localidades, nuzlocke, guardar }: Partida) {
  const gameId = useGameId();
  const [capturando, setCapturando] = useState(false);
  const capturaEnCurso = useRef(false);
  const [mensajeCaptura, setMensajeCaptura] = useState("");
  function estadoCaptura(index: number) {
    const lugar = localidades.find(l => l.entradas.includes(index));
    return lugar ? nuzlocke.estados.get(lugar.clave) : undefined;
  }
  async function capturarPokemon(pokemon: WildPokemon, index: number) {
    if (capturaEnCurso.current || (nuzlocke.activo && estadoCaptura(index))) return;
    capturaEnCurso.current = true;
    setCapturando(true);
    setMensajeCaptura("");
    try {
      const resultado = await capturarParaBuilder(pokemon, gameId);
      const lugar = localidades.find(l => l.entradas.includes(index));
      if (!nuzlocke.activo) guardar(prev => [...prev, pokemon.nombre]);
      if (nuzlocke.activo && lugar) nuzlocke.registrar(lugar.clave, "capturado", pokemon.nombre);
      setMensajeCaptura(resultado === "agregado"
        ? `${pokemon.nombre} añadido al Builder.`
        : nuzlocke.activo ? "Equipo completo · Captura Nuzlocke registrada." : "Equipo completo · Captura guardada en el banquillo.");
    } catch (error) {
      setMensajeCaptura(error instanceof Error ? error.message : "No se pudo añadir la captura. Inténtalo de nuevo.");
    } finally {
      capturaEnCurso.current = false;
      setCapturando(false);
    }
  }
  function perderCaptura(index: number) {
    const lugar = localidades.find(l => l.entradas.includes(index));
    if (!nuzlocke.activo || !lugar || capturaEnCurso.current || estadoCaptura(index)) return;
    nuzlocke.registrar(lugar.clave, "perdido");
    setMensajeCaptura(`Captura perdida en ${lugar.nombre}.`);
  }

  return {
    mensajeCaptura,
    setMensajeCaptura,
    capturas: {
      activo: nuzlocke.activo,
      enCurso: capturando,
      estado: estadoCaptura,
      capturar: capturarPokemon,
      perder: perderCaptura,
    },
  };
}
