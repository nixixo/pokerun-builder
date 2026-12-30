import { test } from "node:test";
import { deepEqual, equal, throws } from "node:assert/strict";
import { resolverDefensa } from "../components/shared/combate/defensa";
import { perfilDefensivo } from "../components/shared/combate/perfilDefensivo";
import { analizarEquipoContraRival } from "../components/guia/equipoVsRival";
import { vincular, intercambiar } from "../components/guia/banquillo";
import { findCatalogMove, catalogMove } from "../components/team-builder/data/moveData";
import type { Slot } from "../components/team-builder/types";
import type { MoveZ } from "../components/team-builder/types/pokemonZ";

test("la tarjeta y el resumen reconocen la misma inmunidad de Levitación", () => {
  const resultado = analizarEquipoContraRival([{
    indice: 0, nombre: "Gastly", tipos: ["poison", "ghost"], habilidad: "Levitación",
    stats: null, movimientos: [], sprite: null, esFake: false,
  }], [], [{type:"ground",count:1}], null);
  deepEqual(resultado.orden[0].enRiesgo, []);
  deepEqual(resultado.resumen.sinRespuesta, []);
  equal(resolverDefensa("ground", { tipos:["poison"], habilidad:"Levitación" },
    { atacante:"Rompemoldes" }).recibido, 2);
});

test("la agregación distingue huecos, inmunidades y resistencias", () => {
  const {perfil, weakMemberIdx, resistMemberIdx} = perfilDefensivo(
    [null,0,0.5,1,2,4], ["fire"], n => n
  );
  deepEqual(perfil.fire, {weak:2,resist:1,immune:1,maxMult:4});
  deepEqual(weakMemberIdx.fire, [4,5]);
  deepEqual(resistMemberIdx.fire, [2]);
});

test("dos capturas de la misma especie conservan su localidad y equipamiento", () => {
  const activo = {name:"Krabby", heldItem:"Restos"} as Slot;
  const entrada = {name:"Krabby", heldItem:"Globo Helio"} as Slot;
  const reservas = {"z:a":entrada};
  const fichas = vincular([{nombre:"Krabby",zona:"a"},{nombre:"Krabby",zona:"b"}],[activo],reservas);
  equal(fichas[1].puesto,0);
  const cambio = {f:fichas[0], puesto:0, entrada};
  const {nuevo,copia} = intercambiar([activo],fichas,reservas,[cambio],0,true);
  equal(nuevo[0],entrada);
  deepEqual(copia,{"z:b":activo});
  throws(()=>intercambiar([activo],fichas,reservas,[cambio,cambio],0,true));
  deepEqual(reservas,{"z:a":entrada});
});

test("el mismo movimiento se resuelve por nombre, código o slug",()=>{
  const m = {name:"Burbuja",internalName:"BUBBLE",category:"Special",type:"water",power:40} as MoveZ;
  for (const n of ["burbuja","BUBBLE","bub-ble"]) {
    const encontrado = findCatalogMove([m],n)!;
    equal(catalogMove(encontrado).power,40);
    equal(catalogMove(encontrado).nameEs,"Burbuja");
  }
});

test("un titular sin localidad vuelve a la caja Nuzlocke con su objeto", () => {
  const titular = {name:"Krabby", heldItem:"Restos"} as Slot;
  const entrada = {name:"Gastly"} as Slot;
  const capturas = [{nombre:"Gastly",zona:"manual:a"}];
  const fichas = vincular(capturas,[titular],{});
  const {nuevo,copia,manuales} = intercambiar([titular],fichas,{},[{f:fichas[0],puesto:0,entrada}],0,true);
  equal(nuevo[0],entrada);
  equal(manuales[0].zona.startsWith("manual:"),true);
  equal(copia["z:"+manuales[0].zona],titular);
  equal(vincular([...capturas,...manuales],nuevo,copia)[1].puesto,undefined);
});
