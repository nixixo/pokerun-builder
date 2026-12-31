import { test } from "node:test";
import { deepEqual, equal, throws } from "node:assert/strict";
import { guideMoves, validateZones } from "../scripts/guide-packages.mjs";
import { battleSlot, battleMember } from "../components/shared/combate/gameEffects";
import { defensa } from "../components/shared/combate/equipo";
import { resolverDefensa } from "../components/shared/combate/defensa";
import { hitosGuia, tramoDeZona } from "../components/guia/levelCaps";
import { guideKey } from "../games/storage";
import { plainProgress, plainZone } from "../components/guia/progressIdentity";
import { getMapMarkers } from "../components/guia/useMapMarkers";
import type { Zone } from "../components/guia/types";
import type { Slot } from "../components/team-builder/types";
import guides from "../games/guides.json" with {type:"json"};
import catalog from "./fixtures/third-catalog.json" with {type:"json"};
import fixture from "./fixtures/third-guide.json" with {type:"json"};

const config = guides["catalog-test"];

test("el Builder y la guía comparten efectos sin modificar el equipo guardado", () => {
  const slot: Slot = {name:"Nimbo", isFake:false, types:["water"], moves:[], abilities:["Bruma"], heldItem:"Brújula de Nimbo"};
  const adapted = battleSlot(slot, config.effects);
  const member = battleMember({habilidad:"Bruma", objeto:"Brújula de Nimbo"}, config.effects);
  equal(defensa(adapted, "ground"), 0);
  equal(resolverDefensa("ground", {tipos:["water"], ...member}).recibido, 0);
  equal(adapted.heldItem, member.objeto);
  equal(member.objeto, "Restos");
  equal(defensa(slot, "ground"), 1);
  equal(slot.heldItem, "Brújula de Nimbo");
  equal(battleSlot(slot),slot);
});

test("las claves históricas y los índices de Z no se aplican a otro juego", () => {
  const key = "pokemon-z-guia-zonas-visitadas:v2";
  equal(guideKey("pokemon-z", key), key);
  equal(guideKey("catalog-test", key), "game:catalog-test:guia:zonas-visitadas:v2");
  equal(plainZone.leer("1",null),"1");
  deepEqual([...plainProgress.leer('["0","1"]',new Set())],["0","1"]);
});

test("los topes y marcadores dependen del juego, incluso con la misma lista de zonas", () => {
  const zones = fixture.zones as Zone[];
  equal(tramoDeZona(zones,0,hitosGuia(config)).cap,12);
  equal(tramoDeZona(zones,0,hitosGuia({})).hito,null);
  equal(tramoDeZona(zones,0,hitosGuia(config)).cap,12);
  const marker = { id:"faro", kind:"ruta" as const, zoneId:"tower", xPct:42, yPct:13 };
  equal(getMapMarkers(zones,[marker])[0].zoneIndex,1);
  validateZones("test",zones,{markers:[marker]});
  throws(()=>validateZones("test",zones,{markers:[{...marker,zoneId:"ausente"}]}),/marcador/);
  throws(()=>validateZones("test",[{...zones[0],pokemon_salvajes:[{nombre:"Nimbo"}]}]),/metodo/);
});

test("la guía puede generar las fichas de ataques desde los datos del Builder", () => {
  const [move] = guideMoves(catalog.moves);
  equal(move.typeApi,"water");
  equal(move.basePower,50);
  equal(move.categoryEn,"Special");
  equal(move.name,"Eco de prueba");
  throws(()=>guideMoves([{internal_name:"TEST"}]), /TEST/);
});
