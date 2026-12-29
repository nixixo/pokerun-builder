import { test } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { standardSlotData } from "../components/team-builder/data/pokemonData";
import { moveSuggestions, learnableSuggestions, pokemonSuggestions } from "../components/team-builder/utils/slotSuggestions";
import type { PokeApiPokemon } from "../components/team-builder/types/pokeapi";

const source = {
  catalog: false, movesZData: [],
  moveList: ["flamethrower", "growl", "fire-blast", "ember"],
  moveEsDisplay: { flamethrower: "Lanzallamas", "fire-blast": "Llamarada" },
};

test("el buscador estándar usa ambos idiomas y respeta el filtro de aprendibles", () => {
  deepEqual(moveSuggestions(source, "llama", null), ["flamethrower", "fire-blast"]);
  deepEqual(moveSuggestions(source, "llama", new Set(["fire-blast"])), ["fire-blast"]);
  deepEqual(moveSuggestions(source, "throw", null), ["flamethrower"]);
  deepEqual(pokemonSuggestions("PIKA", ["bulbasaur", "pikachu"], []), ["pikachu"]);
});

test("las sugerencias sin texto priorizan nivel, MT y tutor", () => {
  deepEqual(learnableSuggestions(source, new Set(source.moveList), {
    flamethrower: { type:"level", level: 34 }, growl: { type:"tutor" },
    "fire-blast": { type:"mt" }, ember: { type:"level", level: 8 },
  }, "es"), ["ember","flamethrower","fire-blast","growl"]);
});

test("la forma oficial conserva sus datos al seleccionarla desde otro catálogo", () => {
  const data: PokeApiPokemon = {
    name: "charizard-mega-x",
    types: [{type:{name:"fire"}}, {type:{name:"dragon"}}],
    sprites: {front_default:null, other:{"official-artwork":{front_default:"art.png"}}},
    stats: [{base_stat:130,stat:{name:"attack"}}],
    moves: [{move:{name:"ember"}},{move:{name:"ember"}}],
  };
  const slot = standardSlotData(data, data.name);
  equal(slot.name,"Mega Charizard X");
  equal(slot.sprite,"art.png");
  equal(slot.stats?.ATK,130);
  deepEqual(slot.learnableMoves,["ember"]);
  deepEqual(slot.types, ["fire","dragon"]);
  deepEqual({...slot,name:"base"},{...standardSlotData(data),name:"base"});
});
