import { deepEqual, equal } from "node:assert/strict";
import { test } from "node:test";
import datosGuia from "../data-src/pokemon_z_guia.json" with { type: "json" };
import type { Zone } from "../components/guia/types";

const guia = datosGuia as Zone[];

test("el bastión de Canola conserva tres combates previos con equipos propios", () => {
  const zona = guia.find((entry) => entry.zona === "BASTIÓN DE LA REGENTE CANOLA (1º MEDALLA)")!;
  const menores = zona.entrenadores.filter((trainer) => trainer.tipo === "menor");
  equal(menores.length, 3);
  deepEqual(menores.map((trainer) => ({
    nombre: trainer.nombre,
    equipo: trainer.equipo.map((mon) => [mon.especie, mon.nivel]),
  })), [
    { nombre: "Mosquetera María", equipo: [["Riolu", "14"]] },
    { nombre: "Mosquetero Alexandre", equipo: [["Kricketot", "13"], ["Mienfoo", "13"]] },
    { nombre: "Mosquetero Micael", equipo: [["Machop", "13"], ["Kricketot", "13"]] },
  ]);
  const lideres = zona.entrenadores.filter((trainer) => trainer.tipo === "importante");
  equal(lideres.length, 1);
  equal(lideres[0].nombre, "Regente Canola");
  deepEqual(lideres[0].equipo.map((mon) => [mon.especie, mon.nivel]), [
    ["Croagunk", "14"], ["Meditite", "14"], ["Kricketune", "15"],
  ]);
});

test("Amicia y Hugo conservan sus dos Pokémon y Psicorrayo es un movimiento", () => {
  const zona = guia.find((entry) => entry.zona === "Ruta 6")!;
  equal(zona.entrenadores.some((trainer) => trainer.nombre === "Psicorrayo"), false);
  for (const [nombre, segundo] of [["Recluta Azoth Amicia", "Dottler"], ["Recluta Azoth Hugo", "Golbat"]]) {
    const trainer = zona.entrenadores.find((entry) => entry.nombre === nombre)!;
    deepEqual(trainer.equipo.map((mon) => [mon.especie, mon.nivel]), [["Solosis Z", "25"], [segundo, "25"]]);
    equal(trainer.equipo[0].movimientos.includes("Psicorrayo"), true);
  }
});
