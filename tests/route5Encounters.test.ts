import { deepEqual, equal } from "node:assert/strict";
import { test } from "node:test";
import guia from "../data-src/pokemon_z_guia.json" with { type: "json" };

test("Ruta 5 distingue las dos tablas de hierba y conserva sus encuentros compartidos", () => {
  const ruta = guia.find((zone) => zone.zona === "Ruta 5")!;
  for (const especie of ["Espurr", "Ditto"]) {
    deepEqual(ruta.pokemon_salvajes.filter((p) => p.nombre === especie).map((p) => p.metodo), [
      "hierba alta - Zona 1", "hierba alta - Zona 2",
    ]);
  }
  for (const metodo of ["hierba alta - Zona 1", "hierba alta - Zona 2", "caña de pescar"]) {
    equal(ruta.pokemon_salvajes.filter((p) => p.metodo === metodo).reduce((sum, p) => sum + parseInt(p.porcentaje, 10), 0), 100);
  }
  equal(ruta.pokemon_salvajes.length, 15);
});
