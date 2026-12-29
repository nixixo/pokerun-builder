import { equal, ok } from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { clave } from "../components/shared/normalizar";
import { createGlobalSearchIndex, materialesLlave, searchGlobalIndex } from "../components/guia/useGlobalSearchIndex";
import { equipoSegunInicial } from "../components/guia/useStarterChoice";
import type { Zone } from "../components/guia/types";

const zonas: Zone[] = JSON.parse(readFileSync("data-src/pokemon_z_guia.json", "utf8"));
test("el catálogo resuelve las especies y formas de cada zona", () => {
  const dex = new Set(JSON.parse(readFileSync("data-src/pokemon_z_completo.json", "utf8")).map((p: {name:string}) => clave(p.name)));
  for (const z of zonas) {
    for (const p of z.pokemon_salvajes) ok(dex.has(clave(p.nombre)) || dex.has(clave(p.spriteBase ?? "")), z.zona + " " + p.nombre);
    for (const t of z.entrenadores) for (const p of t.equipo) ok(dex.has(clave(p.especie)) || dex.has(clave(p.spriteBase ?? "")), t.nombre + " " + p.especie);
  }
});
test("los materiales de la llave incluyen las diez pescas del Lugar Misterioso", () => {
  const index = createGlobalSearchIndex(zonas);
  materialesLlave.forEach((m,i) => {
    const hits = searchGlobalIndex(index, m, index.length).filter(hit => hit.materiales?.includes(m));
    equal(new Set(hits.map(h=>h.label)).size,[12,25,22][i]);
  });
  equal(zonas.find(z=>z.zona==="LUGAR MISTERIOSO")?.pokemon_salvajes.length,10);
});
test("Kalos Este separa la hierba del equipo de Crisanto", () => {
  const zona=zonas.find(z=>z.zona==="BATALLA DE KALOS ESTE")!;
  equal(zona.pokemon_salvajes.length,6);
  const aliado=zona.entrenadores.find(t=>t.nombre==="Crisanto aliado")!;
  equal(equipoSegunInicial(aliado.equipo,"Chespin").at(-1)?.especie,"Greninja");
});

import { resolverLugares, fusionarLugar } from "../components/guia/lugares";
import { visitasDeGuia } from "../components/guia/visitas";
import { deepEqual } from "node:assert/strict";

test("Zonas conserva todos los encuentros y sus tramos, incluso especies repetidas", () => {
  const visitas = visitasDeGuia(resolverLugares(zonas), zonas);
  const ids = visitas.flatMap(l => l.entradas);
  zonas.forEach((z,i) => {
    if (z.pokemon_salvajes.length) equal(ids.filter(j => j === i).length, 1, z.zona);
  });
  for (const visita of visitas) {
    const lista = fusionarLugar(zonas, visita).pokemon_salvajes;
    deepEqual(lista, visita.entradas.flatMap(i => zonas[i].pokemon_salvajes), visita.nombre);
    if (/pantano profano/i.test(visita.nombre) && lista.length) {
      deepEqual([1,2,3].map(n => lista.filter(p => p.metodo?.includes("Zona " + n)).length), [8,8,8]);
    }
  }
});

test("la última visita limita los drops antes de ordenar los resultados", () => {
  const indice = createGlobalSearchIndex(zonas);
  for (const material of materialesLlave) {
    const todas = searchGlobalIndex(indice, material).filter(h => h.drop);
    const corte = Math.max(...todas.map(h => h.zoneIndex)) - 1;
    deepEqual(searchGlobalIndex(indice, material, Infinity, corte).filter(h => h.drop), todas.filter(h => h.zoneIndex <= corte));
    ok(todas.some(h => h.zoneIndex > corte));
  }
});
