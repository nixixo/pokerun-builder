import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";
import { analyzeRivalTeam } from "../components/guia/battlePrep";
import { analizarEquipoContraRival } from "../components/guia/equipoVsRival";
import { ataquesDe, perfil } from "../components/guia/planEquipo";
import { TYPE_RELATIONS } from "../components/guia/typeRelations";
import { defensa } from "../components/shared/combate/equipo";
import { perfilDefensivo } from "../components/shared/combate/perfilDefensivo";
import { ALL_TYPES } from "../components/shared/combate/typeChart";
import { scorePokemonCandidate } from "../components/team-builder/utils/defensiveCalculations";
import type { Slot } from "../components/team-builder/types";

const slot: Slot = {
  name: "Prueba", types: ["electric"], abilities: ["Levitación"], isFake: false, moves: [],
};

test("el ranking del builder conserva las inmunidades del equipo y de cada candidato", () => {
  const actual = perfilDefensivo([slot], ALL_TYPES, (s,t) => defensa(s,t));
  deepEqual(actual.respuestas.ground, [0]);
  const sinVentaja = scorePokemonCandidate(actual.perfil, ["flying"], TYPE_RELATIONS, null);
  equal(sinVentaja.reduces.includes("ground"), false);
  const expuesto = perfilDefensivo([{...slot, heldItem:"Bola Férrea"}], ALL_TYPES, (s,t) => defensa(s,t));
  const candidato = scorePokemonCandidate(expuesto.perfil, ["electric"], TYPE_RELATIONS, "Levitación");
  equal(candidato.immunities.includes("ground"), true);
  equal(candidato.criticalAdds.includes("ground"), false);
  equal(scorePokemonCandidate(expuesto.perfil, ["electric"], TYPE_RELATIONS).criticalAdds.includes("ground"), true);
});

test("el as y las debilidades comunes aplican habilidades y objetos por separado", () => {
  const mon = { especie:"Prueba", nivel:"28", habilidad:"Levitación", objeto:"", naturaleza:null, movimientos:[] };
  const rival = analyzeRivalTeam({ nombre:"Rival", equipo:[mon, {...mon, habilidad:"", objeto:"Globo Helio"}] },
    () => ({types:["electric"], typesEs:["Eléctrico"], stats:null}));
  equal(rival.aceWeaknesses.includes("ground"), false);
  equal(rival.sharedWeaknesses.some(t => t.type === "ground"), false);
});

test("guía y planificador distinguen Rompemoldes de una inmunidad por objeto", () => {
  for (const [habilidad, objeto, esperado] of [["", "", false], ["Rompemoldes", "", true],
    ["Rompemoldes", "Globo Helio", false], ["", "Bola Férrea", true]] as const) {
    const rival = { nombre:"Rival", nivel:28, tipos:["electric" as const], stats:null, habilidad:"Levitación", objeto };
    const mio = { indice:0, nombre:"Prueba", tipos:["ground" as const], movimientos:[], habilidad, stats:null, sprite:null, esFake:false };
    const ficha = analizarEquipoContraRival([mio], [rival], [], rival).orden[0];
    equal(ficha.golpeaAs, esperado);
    equal(ficha.golpeaA, Number(esperado));
    const plan = perfil({...slot, types:mio.tipos, abilities:[habilidad]}, [[{...rival, ataques:[], inverso:false}]]);
    equal(plan.duelos[0][0], esperado);
  }
});

test("un rival con Rompemoldes puede amenazar al equipo aunque otro no pueda", () => {
  const mio = { indice:0, nombre:"Prueba", tipos:["electric" as const], movimientos:[], habilidad:"Levitación", stats:null, sprite:null, esFake:false };
  const ataque = {type:"ground" as const, count:2, atacantes:["", "Rompemoldes"]};
  const informe = analizarEquipoContraRival([mio], [], [ataque], null);
  deepEqual(informe.orden[0].enRiesgo, ["ground"]);
  deepEqual(informe.resumen.sinRespuesta, ["ground"]);
});

test("el banquillo usa Poder Oculto y la conversión elegida sin inventar una habilidad", () => {
  const s: Slot = {...slot, abilities:["Piel Feérica", "Levitación"], moves:[
    {name:"Placaje", type:"normal", category:"Physical"},
    {name:"Poder Oculto", type:"normal", hiddenPowerType:"ice", category:"Special"},
    {name:"Danza", type:"water", category:"Status"},
  ]};
  deepEqual(ataquesDe(s), ["normal", "ice"]);
  deepEqual(ataquesDe({...s, activeAbility:"Piel Feérica"}), ["fairy", "ice"]);
});
