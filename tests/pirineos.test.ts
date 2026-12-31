import {test} from "node:test";
import {deepEqual,equal} from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {Zone} from "../components/guia/types";
import {resolverLugares} from "../components/guia/lugares";
import {localidadesCapturaZ,unificarPirineos} from "../components/guia/pirineos";

test("Pirineos comparte captura sin perder las visitas ni la ubicación de Le Prodige",()=>{
  const zonas:Zone[]=JSON.parse(readFileSync("data-src/pokemon_z_guia.json","utf8"));
  const lugares=resolverLugares(zonas);
  const grupo=localidadesCapturaZ(lugares).filter(l=>l.clave.startsWith("pirineos"));
  equal(grupo.length,1);
  equal(grupo[0].entradas.length,4);
  equal(lugares.filter(l=>l.clave.startsWith("pirineos")).length,2);
  const costa=grupo[0].entradas.map(i=>zonas[i]).find(z=>z.zona.includes("Frontera con Paldea"));
  equal(costa?.notas_generales.filter(n=>n.includes("Le Prodige")).length,1);
});

test("La captura anterior de la costa cuenta en Kalos y la adicional pasa a la caja",()=>{
  const costa="pirineos opcional",kalos="pirineos de kalos";
  deepEqual(unificarPirineos([[costa,"perdido"]]),[[kalos,"perdido"]]);
  deepEqual(unificarPirineos([[kalos,"capturado","A"],[costa,"capturado","B"]]),
    [[kalos,"capturado","A"],["manual:pirineos-"+costa,"capturado","B"]]);
  deepEqual(unificarPirineos([[kalos,"perdido"],[costa,"capturado","B"]]),[[kalos,"capturado","B"]]);
});
