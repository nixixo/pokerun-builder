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
