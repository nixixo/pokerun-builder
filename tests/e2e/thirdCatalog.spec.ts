import { expect, test } from "@playwright/test";
test.skip(process.env.NEXT_PUBLIC_TEST_CATALOG !== "1", "Requiere un build con catálogo de prueba.");

test("un tercer juego permite buscar, elegir movimientos, consultar objetos y restaurar el equipo", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pokédex: Pokedex", exact: true }).click();
  await page.getByRole("button", { name: /Catálogo de prueba/ }).click();

  const species = page.getByPlaceholder("Pokémon", { exact: true }).first();
  await species.fill("nimbo");
  await expect(page.getByRole("button", { name: "Nimbo", exact: true })).toBeInViewport();
  await species.press("ArrowDown");
  await species.press("Enter");
  await expect(page.locator('[data-slot-idx="0"]').getByLabel(/Habilidad activa · Nimbo/)).toHaveValue("Bruma");

  const move = page.getByPlaceholder("Ataque 1", { exact: true }).first();
  await move.fill("eco");
  await expect(page.getByRole("button", { name: /^Eco de prueba/ })).toBeInViewport();
  await move.press("ArrowDown");
  await move.press("Enter");
  await expect(move).toHaveValue("Eco de prueba");

  await page.getByRole("button", { name: "Objetos", exact: true }).click();
  const items = page.getByRole("dialog", { name: "Objetos" });
  await expect(items.getByText("Brújula de Nimbo", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: "Pokédex: Catálogo de prueba", exact: true })).toBeVisible();
  await expect(species).toHaveValue("Nimbo");
  await expect(move).toHaveValue("Eco de prueba");
});

const route = "/j/catalog-test/guia";

test("guía independiente, combate, caja y evolución en móvil", async ({page}) => {
  const errores: string[] = [];
  page.on("pageerror", e => errores.push(e.message));
  const urls: string[] = [];
  page.on("request", r => { if (r.url().includes("/generated/")) urls.push(r.url()); });
  await page.setViewportSize({width:375,height:800});
  await page.goto(route);
  const boton = (name:string) => page.getByRole("button", {name,exact:true});
  await expect(page.getByText(/Guardiana Alba/).first()).toBeVisible();
  await expect(boton("Mapa")).toHaveCount(0);
  await boton("Marcar visitada").click();
  await boton("Banquillo 0").click();
  await boton("Añadir Pokémon").click();
  const input = page.getByLabel("Nombre del Pokémon",{exact:true});
  await input.fill("nimbo");
  await boton("Nimbo").click();
  await page.getByRole("button",{name:/Reserva Nimbo/}).click();
  await boton("Ver ficha").click();
  await boton("Evolucionar a Rocío · Nv. 10").click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("game:catalog-test:guia:capturas:v1"))).toBe('["Rocío"]');
  await page.reload();
  await boton("Banquillo 1").click();
  await page.getByRole("button",{name:/Reserva Rocío/}).click();
  await boton("Destino 1 · Libre").click();
  await boton("Poner a Rocío en el puesto 1").click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("pokerun-builder-team-catalog-test") ?? "[]")[0]?.name)).toBe("Rocío");
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("guia:") || k.includes("pokemon-z")))).toEqual([]);
  expect(urls.filter(u=> !u.includes("/generated/catalog-test/"))).toEqual([]);
  expect(errores).toEqual([]);
});

test("dos descargas independientes y borrado selectivo sin red",async ({page,context})=>{
  test.setTimeout(60000);
  page.setDefaultTimeout(12000);
  page.on("pageerror", error => console.error(page.url(),error.message));
  const boton = (name:string) => page.getByRole("button", {name,exact:true});
  for (const path of ["/guia", route]) {
    await page.goto(path, {waitUntil:"domcontentloaded"});
    await page.getByRole("button",{name:/Sin conexión$/}).click();
    await page.getByRole("button",{name:/^Descargar Guía/}).click();
    await expect(boton("Eliminar descarga")).toBeVisible({timeout:40000});
  }
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(/Guardiana Alba/).first()).toBeVisible();
  await page.getByRole("button",{name:/Sin conexión$/}).click();
  await boton("Eliminar descarga").click();
  await expect(boton("Eliminar descarga")).toHaveCount(0);
  await page.goto("/guia");
  await expect(boton("Mapa")).toBeVisible();
  await page.getByRole("button",{name:/Sin conexión$/}).click();
  await expect(boton("Eliminar descarga")).toBeVisible();
});

test("el simulador usa la ficha, los movimientos y el tope del tercer juego", async ({page}) => {
  await page.addInitScript(() => {
    const team = Array.from({length:6},(_,i)=>({
      name:i ? "" : "Nimbo", isFake:false, types:i ? ["", ""] : ["water", ""],
      moves:Array.from({length:4},(_,j)=>({name:i || j ? "" : "Eco de prueba", category:"Special"}))
    }));
    localStorage.setItem("pokerun-builder-team-catalog-test",JSON.stringify(team));
  });
  await page.goto(route);
  await page.getByRole("tab",{name:"Simulador"}).click();
  const panel = page.getByRole("tabpanel",{name:"Simulador"});
  await expect(panel).toContainText("Equipo de Catálogo de prueba · Nv. 12");
  await expect(panel).toContainText("Eco de prueba");
  await expect(panel).not.toContainText("Pokémon Z");
});

test("el modo Nuzlocke y las copias del tercer juego conservan el historial Z", async ({page}) => {
  await page.goto(route);
  await page.evaluate(()=>localStorage.setItem("guia:capturas:v1",'["Banette"]'));
  await page.getByRole("switch",{name:"Modo Nuzlocke"}).locator("..").click();
  await page.getByRole("button",{name:"Progreso",exact:true}).click();
  const promise = page.waitForEvent("download");
  await page.getByRole("button",{name:"Exportar JSON"}).click();
  const file = await promise;
  const chunks = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk);
  const backup = JSON.parse(Buffer.concat(chunks).toString());
  expect(backup.juego).toBe("catalog-test");
  expect(backup.progreso.modoNuzlocke).toBe(true);
  expect(backup.progreso.capturas).toEqual([]);
  await page.goto("/guia");
  await expect(page.getByRole("switch",{name:"Modo Nuzlocke"})).not.toBeChecked();
  await expect(page.getByRole("button",{name:"Banquillo 1"})).toBeVisible();
  await page.getByRole("button",{name:"Progreso",exact:true}).click();
  await page.getByLabel("Archivo de progreso").setInputFiles({name:"otro.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(backup))});
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem("guia:capturas:v1"))).toBe('["Banette"]');
});
