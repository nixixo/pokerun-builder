import {test,expect} from "@playwright/test";
test("Explorar y abrir fichas sin red en pantalla pequeña",async({page,context})=>{
  test.setTimeout(100000);
  await page.setViewportSize({width:360,height:640});
  await page.goto("/guia");
  await page.getByRole("button",{name:"Sin conexión",exact:true}).click();
  await page.getByRole("button",{name:/^Descargar Guía/}).click();
  await expect(page.getByText(/Guía y mapa disponibles/)).toBeVisible({timeout:60000});
  await context.setOffline(true);
  await page.reload();
  const menu=page.locator("aside");
  await menu.getByRole("button",{name:/Explorar/i}).click();
  await menu.getByRole("button",{name:"Zonas",exact:true}).click();
  const list=menu.locator("#guide-navigation .overflow-y-auto").first();
  expect(await list.evaluate(el=>el.clientHeight)).toBeGreaterThan(110);
  await menu.getByLabel("Buscar lugar").fill("pantano");
  await menu.getByRole("button",{name:/Pantano Profano/i}).click();
  await page.locator('[data-category="pokemon"]').click();
  await expect(page.locator("#guide-zone-detail h3").filter({hasText:/Hierba alta - Zona/})).toHaveCount(3);
  const search=page.getByLabel("Buscar en toda la guía");
  await search.fill("Regente F3");
  await search.press("Enter");
  await page.getByRole("button",{name:"Ver",exact:true}).click();
  for (const label of ["Calco","Mineral Evolutivo","Triataque"]) {
    const info=page.getByLabel("Información de "+label,{exact:true}).first();
    if(await page.evaluate(()=>navigator.maxTouchPoints)) await info.tap({timeout:5000});
    else await info.click({timeout:5000});
    await expect(page.getByRole("dialog").locator("p")).not.toBeEmpty();
    await page.getByLabel("Cerrar información").click();
  }
});

test("Visita, filtro de materiales y baja tras evolucionar",async({page})=>{
  test.setTimeout(22000);
  await page.setViewportSize({width:360,height:640});
  await page.goto("/guia");
  const panel=page.locator('details[aria-label="Capturas Nuzlocke"]');
  await panel.getByRole("switch").locator("..").click();
  await page.getByRole("button",{name:"Marcar visitada",exact:true}).click();
  await expect(panel.getByText("Visitada · Sin captura").first()).toBeVisible();
  const search=page.getByLabel("Buscar en toda la guía");
  await search.fill("Pokétoxina");
  await page.getByRole("button",{name:"Hasta mi última visita"}).click();
  await expect(page.getByText(/Incluye hasta Pueblo Lienzo/i)).toBeVisible();
  await page.getByRole("button",{name:"Toda la guía",exact:true}).click();
  await page.getByLabel("Limpiar la búsqueda").click();
  await page.locator('[data-category="pokemon"]').click();
  await page.getByLabel("Capturar Krabby",{exact:true}).click();
  await page.getByText(/Mi equipo y banquillo ·/).click();
  await page.getByRole("button",{name:/Evolucionar a Kingler/i}).click();
  const activo=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("pokerun-builder-team-pokemon-z")!)[0].name);
  await expect.poll(activo).toBe("Kingler");
  page.once("dialog",d=>d.accept());
  await page.getByRole("button",{name:"Descartar",exact:true}).click();
  await expect.poll(activo).toBe("");
  await page.reload();
  await panel.getByRole("checkbox").locator("..").click();
  await expect(panel.getByLabel("Estado de captura en Pueblo Lienzo",{exact:true})).toHaveValue("perdido");
});

test("Chespin conserva el puesto en sus dos evoluciones Z",async({page})=>{
  await page.setViewportSize({width:360,height:640});
  await page.addInitScript(()=>localStorage.setItem("pokerun-builder-team-pokemon-z",JSON.stringify(
    Array.from({length:6},(_,i)=>({name:i===2?"Chespin":"",isFake:false,types:["grass"],
      moves:Array.from({length:4},()=>({name:"",category:"Physical",type:null}))})))));
  await page.goto("/guia");
  await page.getByText(/Mi equipo y banquillo ·/).click();
  await page.getByRole("button",{name:/Evolucionar a Quilladin · Nv. 18/}).click();
  await expect(page.locator("details").filter({hasText:"Mi equipo y banquillo"}).first()).toContainText("Quilladin · Puesto 3");
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("pokerun-builder-team-pokemon-z")!)[2].types)).toEqual(["grass","ground"]);
  await page.getByRole("button",{name:/Evolucionar a Chesnaught · Nv. 45/}).click();
  await expect(page.locator("details").filter({hasText:"Mi equipo y banquillo"}).first()).toContainText("Chesnaught Z · Puesto 3");
});

test("Cueva Refulgente muestra Nubes de polvo en el encabezado y las fichas", async ({page}) => {
  await page.setViewportSize({width:360,height:740});
  await page.addInitScript(()=>localStorage.setItem("guia:lastZoneIndex", "31"));
  await page.goto("/guia");
  const detalle = page.locator("#guide-zone-detail");
  await expect(detalle.locator("h2").first()).toContainText(/Cueva Refulgente/i);
  await page.locator('[data-category="pokemon"]').click();
  await expect(detalle.getByRole("heading",{name:"Nubes de polvo",exact:true})).toBeVisible();
  await expect(detalle.getByText("Nubes de polvo",{exact:true}).nth(1)).toBeVisible();
  await expect(detalle.getByText("nubes de polvo",{exact:true})).toHaveCount(0);
});
