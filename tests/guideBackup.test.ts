import { deepEqual, equal, throws } from "node:assert/strict";
import { test } from "node:test";
import { exportarProgreso, importarProgreso, leerCopiaProgreso } from "../components/guia/progresoJson";

function memoria(seed: Record<string, string> = {}) {
  const datos = new Map(Object.entries(seed));
  return { datos, leer: (key: string, anterior?: string) => datos.get(key) ?? (anterior ? datos.get(anterior) : null) ?? null, escribir: (key: string, value: string) => { datos.set(key, value); } };
}

test("la copia restaura todo el progreso y preferencias sin tocar el Builder", () => {
  const origen = memoria();
  const copia = exportarProgreso(origen);
  copia.progreso.zonasVisitadas = ["zona-test"];
  for (const categoria of ["mts", "paginas-alquimia", "habitantes-acrilico", "nidos-alfa"]) copia.progreso[categoria] = [`id-${categoria}`];
  copia.progreso.pendientes = [{ id: "pendiente", zonaId: "zona-test", zonaNombre: "Ruta", tipo: "Objeto", nombre: "Poción", detalle: "Casa", requisitos: [] }];
  copia.progreso.capturasNuzlocke = [["ruta-1", "capturado", "Pikachu"], ["ruta-2", "perdido"]];
  copia.progreso.modoNuzlocke = true;
  copia.progreso.mostrarResueltas = true;
  copia.progreso.nuzlockePlegado = true;
  copia.progreso.batallaPlegada = true;
  copia.progreso.inicial = "Froakie";
  copia.progreso.ultimaZona = "zona-test";
  copia.progreso.vista = "mapa";
  copia.progreso.modo = "zonas";
  const destino = memoria({ "builder-team": "equipo intacto" });
  importarProgreso(leerCopiaProgreso(JSON.stringify(copia)), destino);
  deepEqual(exportarProgreso(destino).progreso, copia.progreso);
  equal(destino.datos.get("builder-team"), "equipo intacto");
  // Una copia vacía también borra marcas anteriores, sin revivir claves antiguas.
  importarProgreso(exportarProgreso(origen), destino);
  deepEqual(exportarProgreso(destino).progreso, exportarProgreso(origen).progreso);
});

test("rechaza copias incompletas, de otra versión o malformadas antes de escribir", () => {
  const almacen = memoria({ conservar: "sí" });
  const copia = exportarProgreso(almacen);
  for (const invalida of [
    { ...copia, version: 2 }, { ...copia, juego: "otro" },
    { ...copia, progreso: {} },
    { ...copia, progreso: { ...copia.progreso, inyectada: "x" } },
    { ...copia, progreso: { ...copia.progreso, capturasNuzlocke: [["ruta", "otro"]] } },
    { ...copia, progreso: { ...copia.progreso, pendientes: [{ nombre: "incompleto" }] } },
  ]) {
    throws(() => importarProgreso(invalida as typeof copia, almacen));
    equal(almacen.datos.size, 1);
  }
  throws(() => leerCopiaProgreso("no json"));
  throws(() => leerCopiaProgreso(" ".repeat(2 * 1024 * 1024 + 1)));
});

test("exporta las marcas antiguas usando los mismos IDs migrados de la Guía", () => {
  const almacen = memoria({ "pokemon-z-guia-zonas-visitadas": '["PUEBLO LIENZO"]', "guia:lastZoneIndex": "0" });
  const copia = exportarProgreso(almacen);
  equal(typeof copia.progreso.ultimaZona, "string");
  deepEqual(copia.progreso.zonasVisitadas, [copia.progreso.ultimaZona]);
});

import { exportarPartida, leerPartida, restaurarPartida } from "../components/guia/partidaJson";

test("partida Z completa, plantilla y guía antigua conservan su alcance", () => {
  const clave = "pokerun-builder-team-pokemon-z";
  const slot = { name:"Krabby", types:["water"], isFake:false, moves:Array(4).fill({name:"Burbuja",category:"Special"}) };
  const seis = Array(6).fill(slot);
  const destino = memoria({[clave]:JSON.stringify(seis),"guia:capturas:v1":'["Krabby"]'});
  const copia = exportarPartida(destino);
  equal(copia.version,2);
  const otro = memoria();
  restaurarPartida(leerPartida(JSON.stringify(copia)),otro);
  equal(otro.datos.get(clave),JSON.stringify(copia.equipo));
  equal(otro.datos.get("guia:capturas:v1"),'["Krabby"]');
  const antes = new Map(otro.datos);
  throws(()=>restaurarPartida(leerPartida(JSON.stringify({...copia,equipo:[]})),otro));
  deepEqual(otro.datos,antes);
  restaurarPartida(leerPartida(JSON.stringify(seis)),otro);
  equal(otro.datos.get("guia:capturas:v1"),'["Krabby"]');
  restaurarPartida(leerPartida(JSON.stringify(exportarProgreso(memoria()))),otro);
  equal(otro.datos.get(clave),antes.get(clave));
  restaurarPartida(leerPartida(JSON.stringify(Array(36).fill(slot))),otro);
  equal(Object.keys(JSON.parse(otro.datos.get("guia:reservas:v1")!)).length,30);
});

test("el tercer juego no restaura ni modifica partidas de Z o Global", () => {
  const id = "catalog-test";
  const equipo = Array(6).fill({ name:"Nimbo", types:["water"], isFake:false, moves:Array(4).fill({name:"Eco",category:"Special"}) });
  const db = memoria({"guia:capturas:v1":'["Banette"]', "pokerun-builder-team-standard":"global",
    "pokerun-builder-team-pokemon-z":"z"});
  const partida = exportarProgreso(db, id);
  deepEqual(partida.progreso.capturas, []);
  partida.progreso.capturas = ["Nimbo"];
  restaurarPartida({guia:partida, equipo}, db, id);
  const copia = exportarPartida(db, id);
  equal(copia.juego, id);
  equal(copia.version, 2);
  deepEqual(copia.progreso.capturas, ["Nimbo"]);
  equal(db.datos.get("guia:capturas:v1"), '["Banette"]');
  equal(db.datos.get("pokerun-builder-team-standard"), "global");
  equal(db.datos.get("pokerun-builder-team-pokemon-z"), "z");
  const antes = new Map(db.datos);
  throws(() => leerPartida(JSON.stringify(copia)));
  throws(() => restaurarPartida({guia:partida},db));
  const archivo = JSON.stringify({formato:"pokerun-equipo",version:1,juego:id,equipo});
  throws(() => leerPartida(archivo, "standard"));
  equal(leerPartida(archivo, id).equipo?.[0].name, "Nimbo");
  deepEqual(db.datos, antes);
});
