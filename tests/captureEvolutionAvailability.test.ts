import assert from "node:assert/strict";
import { test } from "node:test";
import guide from "../data-src/pokemon_z_guia.json" with { type: "json" };
import evolutionData from "../data-src/evoluciones.json" with { type: "json" };
import { buildCaptureCandidates } from "../components/guia/battlePrep";
import { objetosDisponiblesAntesDe } from "../components/guia/objetosEvolutivosDisponibles";
import type { Requisito, Zone } from "../components/guia/types";
import type { SpeciesInfo } from "../components/guia/useSpeciesData";

const zones = guide as Zone[];
const zona = (nombre: string) => zones.findIndex((entry) => entry.zona === nombre);

test("Ruta 2 no recomienda Cloyster ni Slowbro a partir de las capturas iniciales", () => {
  const info = (name: string): SpeciesInfo | null => {
    if (name === "Cloyster") return { types: ["water", "ice"], typesEs: ["Agua", "Hielo"], stats: null };
    if (name === "Slowbro") return { types: ["water", "psychic"], typesEs: ["Agua", "Psíquico"], stats: null };
    if (name === "Shellder" || name === "Slowpoke") return { types: ["water"], typesEs: ["Agua"], stats: null };
    return null;
  };
  const pasos = (name: string) => evolutionData.evoluciones.filter((paso) => paso.de === name);
  const { candidates } = buildCaptureCandidates(
    zones, -1, zona("Ruta 2"), [], ["water", "ice", "psychic"], info, 15, pasos,
  );
  assert.deepEqual(candidates.map((candidate) => candidate.evolucion?.nombre ?? candidate.name).sort(), ["Shellder", "Slowpoke"]);
  assert.ok(pasos("Slowpoke").every((paso) => !paso.objeto?.endsWith("Galanuez")));

  const despues = buildCaptureCandidates(
    zones, -1, zona("Ruta 8 Parte 3"), [{ type: "ice", count: 1 }], ["water"], info, 15, pasos,
  );
  assert.ok(despues.candidates.some((candidate) => candidate.name === "Shellder" && candidate.evolucion?.nombre === "Cloyster"));
});

test("las piedras, los drops y la Roca del Rey cuentan desde su fuente documentada", () => {
  const ruta8 = zona("Ruta 8 Parte 2");
  assert.ok(!objetosDisponiblesAntesDe(zones, ruta8).has("piedra agua"));
  assert.ok(objetosDisponiblesAntesDe(zones, ruta8 + 1).has("piedra agua"));

  const cueva = zona("Cueva Lóbrega (Opcional)");
  assert.ok(!objetosDisponiblesAntesDe(zones, cueva).has("roca del rey"));
  assert.ok(objetosDisponiblesAntesDe(zones, cueva + 1).has("roca del rey"));
  assert.ok(objetosDisponiblesAntesDe(zones, zona("Cueva Grisalla") + 1).has("piedra lunar"));
  assert.ok(objetosDisponiblesAntesDe(zones, zona("CIUDAD LUMINALIA OESTE") + 1).has("piedra dia"));
});

test("un objeto de una zona anterior puede seguir bloqueado por una habilidad", () => {
  const requisitos: Requisito[] = ["surf"];
  const conObjetoBloqueado = zones.map((entry, i) => i === 0
    ? { ...entry, objetos: [...entry.objetos, { nombre: "Piedra Hielo", detalle: "", requisitos }] }
    : entry);
  const surf = zona("BARCO DEL CAPITÁN LOTO (5º MEDALLA )");
  assert.ok(!objetosDisponiblesAntesDe(conObjetoBloqueado, surf).has("piedra hielo"));
  assert.ok(objetosDisponiblesAntesDe(conObjetoBloqueado, surf + 1).has("piedra hielo"));
});
