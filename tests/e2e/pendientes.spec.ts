import { expect,test } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { Zone } from "../../components/guia/types";

const zonas:Zone[]=JSON.parse(readFileSync("data-src/pokemon_z_guia.json","utf8"));
const visitas=zonas.filter(z=>z.mts.some(m=>m.numero==="MT81"));
for(const width of [360,1280]) test("Tijera X sincroniza visitas y pendientes a "+width,async({page,context})=>{
  await page.setViewportSize({width,height:800});
  await page.goto("/guia");
  if(width===360){
    await page.getByRole("button",{name:"Sin conexión",exact:true}).click();
    await page.getByRole("button",{name:/^Descargar Guía/}).click();
    await expect(page.getByText(/Guía y mapa disponibles/)).toBeVisible({timeout:40000});
    await context.setOffline(true);
  }
  const ir=async(z:Zone)=>{
    await page.evaluate(id=>localStorage.setItem("guia:lastZoneIndex:v2",id),z.id);
    await page.reload();
    if(width===360) await page.getByRole("navigation",{name:"Contenido de esta zona"}).getByRole("button",{name:/^MTs/}).click({timeout:6000});
  };
  const guardar=page.getByRole("button",{name:"Guardar pendiente: MT81 · Tijera X"});
  const marca=page.getByRole("checkbox",{name:"MT81",exact:true});
  const resumen=page.locator("summary").filter({hasText:"Pendientes"});
  await ir(visitas[0]);
  await guardar.click({timeout:6000});
  await ir(visitas[1]);
  await expect(guardar).toHaveAttribute("aria-pressed","true");
  await expect(resumen).toContainText("(1)");
  await marca.locator("..").click();
  await expect(resumen).toContainText("(0)");
  await ir(visitas[0]);
  await expect(marca).toBeChecked();
  await marca.locator("..").click();
  await expect(resumen).toContainText("(0)");
  await guardar.click();
  await resumen.click();
  await page.getByRole("button",{name:/Marcar como hecho: MT81/}).click();
  await expect(marca).toBeChecked();
  await ir(visitas[1]);
  await expect(marca).toBeChecked();
  await expect(resumen).toContainText("(0)");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test("Completar un nido desde Pendientes guarda su casilla",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("guia:lastZoneIndex","16"));
  await page.goto("/guia");
  await page.getByRole("button",{name:/Guardar pendiente: Nido Alfa/}).click({timeout:6000});
  await page.locator("summary").filter({hasText:"Pendientes"}).click();
  await page.getByRole("button",{name:/Marcar como hecho: Nido Alfa/}).click();
  await page.reload();
  await expect(page.getByRole("checkbox",{name:"nido alfa"})).toBeChecked();
  await expect(page.locator("summary").filter({hasText:"Pendientes"})).toContainText("(0)");
});

test("Migra pendientes antiguos de la misma MT y respeta una captura previa",async({page})=>{
  await page.addInitScript(zonas=>{
    if(localStorage.getItem("guia:pendientes:v1")) return;
    localStorage.setItem("guia:lastZoneIndex:v2",zonas[0].id);
    localStorage.setItem("guia:pendientes:v1",JSON.stringify(zonas.map(z=>({
      id:z.id+"-anterior",zonaId:z.id,zonaNombre:z.zona,tipo:"MT",nombre:"MT81 · Tijera X",detalle:z.zona,requisitos:["surf"]
    }))));
  },visitas);
  await page.goto("/guia");
  const resumen=page.locator("summary").filter({hasText:"Pendientes"});
  await expect(resumen).toContainText("(1)");
  await page.evaluate(id=>localStorage.setItem("pokemon-z-guia-progreso-mts:v2",JSON.stringify([id])),visitas[1].mts.find(m=>m.numero==="MT81")!.id);
  await page.reload();
  const marca=page.getByRole("checkbox",{name:"MT81",exact:true});
  await expect(marca).toBeChecked();
  await expect(resumen).toContainText("(0)");
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem("guia:pendientes:v1"))).toBe("[]");
  await marca.locator("..").click();
  await expect(resumen).toContainText("(0)");
});
test("Las páginas de un mismo lugar se completan por separado",async({page})=>{
  await page.addInitScript(id=>localStorage.setItem("guia:lastZoneIndex:v2",id),zonas.find(z=>z.zona==="TALLER QUEMADO")!.id);
  await page.goto("/guia");
  const guardar=page.getByRole("button",{name:/Guardar pendiente: Página de alquimia/});
  await expect(guardar).toHaveCount(2);
  await guardar.first().click();
  await guardar.last().click();
  const resumen=page.locator("summary").filter({hasText:"Pendientes"});
  await expect(resumen).toContainText("(2)");
  await page.getByRole("checkbox",{name:"página de alquimia 1"}).locator("..").click();
  await expect(resumen).toContainText("(1)");
  await resumen.click();
  await page.getByRole("button",{name:/Marcar como hecho: Página de alquimia/}).click();
  await expect(page.getByRole("checkbox",{name:"página de alquimia 2"})).toBeChecked();
  await expect(resumen).toContainText("(0)");
});

for (const width of [360,1280]) test("Jara se guarda junto a su nombre a "+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.addInitScript(id=>localStorage.setItem("guia:lastZoneIndex:v2",id),zonas.find(z=>z.habitante_acrilico?.nombre==="Jara")!.id);
  await page.goto("/guia");
  const boton=page.getByRole("button",{name:"Guardar pendiente: Jara"});
  const nombre=page.getByText("Habitante: Jara",{exact:true});
  await expect(boton).toBeVisible();
  const a=(await nombre.boundingBox())!, b=(await boton.boundingBox())!;
  expect(b.x).toBeGreaterThanOrEqual(a.x+a.width);
  expect(b.y).toBeLessThan(a.y+a.height);
  await boton.click();
  await page.reload();
  await expect(boton).toHaveAttribute("aria-pressed","true");
  await page.getByRole("checkbox",{name:"habitante",exact:true}).locator("..").click();
  await expect(boton).toBeHidden();
  await expect(page.locator("summary").filter({hasText:"Pendientes"})).toContainText("(0)");
});
