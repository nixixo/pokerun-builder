import {test} from "node:test";
import {equal} from "node:assert/strict";
import {nombreCatalogoZ, spriteVariante} from "../components/guia/nombresZ";
import {vincular} from "../components/guia/banquillo";
import type {Slot} from "../components/team-builder/types";

test("Porygon regional se vincula al primer estadio sin confundirse con Porygon-Z",()=>{
  equal(nombreCatalogoZ("Porygon Regional"),"Porygon");
  equal(nombreCatalogoZ("Porygon Z"),"Porygon");
  equal(nombreCatalogoZ("Porygon-Z Z"),"Porygon-Z");
  equal(nombreCatalogoZ("Mega Lucario Z"),"Mega Lucario Z");
  const equipo = [{name:"Porygon-Z"},{name:"Porygon"}] as Slot[];
  const fichas = vincular([{nombre:"Porygon Regional"},{nombre:"Porygon-Z Z"}],equipo,{});
  equal(fichas[0].puesto,1);
  equal(fichas[1].puesto,0);
  equal(spriteVariante("Farfetch’d Galar")?.endsWith("083_1.png"),true);
  equal(spriteVariante("Zigzagoon Galar")?.endsWith("263_1.png"),true);
});
