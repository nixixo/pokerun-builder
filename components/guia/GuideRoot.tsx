"use client";

import { GameContext } from "@/games/context";
import type { PokedexId } from "../team-builder/data/gameRegistry";
import Guia from "./Guia";

export default function GuideRoot({id}: {id: PokedexId}) {
  return <GameContext.Provider value={id}><Guia key={id} /></GameContext.Provider>;
}
