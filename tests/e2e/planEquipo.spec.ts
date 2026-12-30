import {test,expect} from "@playwright/test";
for(const width of [360,1280]) test("Zafra · recomienda sin modificar titulares a "+width,async({page})=>{
  await page.setViewportSize({width,height:760});
  await page.route("https://**/*",route=>route.abort());
  await page.addInitScript(()=>{
    localStorage.setItem("pokerun-builder-active-pokedex","pokemon-z");
    localStorage.setItem("guia:capturas:v1",JSON.stringify(["Krabby","Chespin","Gengar","Crobat","Gardevoir","Gastly","Scizor","Lucario"]));
  });
  await page.goto("/");
  await expect(page.getByText(/Planificar equipo|Guía y capturas/)).toHaveCount(0);
  await page.goto("/guia");
  await expect(page.getByText(/Planificar equipo|Guía y capturas/)).toHaveCount(0);
  const buscar=page.getByLabel("Buscar en toda la guía");
  await buscar.fill("Regente Zafra");
  await buscar.press("Enter");
  await expect(page.locator("#guide-zone-detail")).toContainText("Regente Zafra");
  if(width<700) await page.getByRole("button",{name:"Ver",exact:true}).click();
  await page.getByRole("tab",{name:"Simulador"}).click();
  const equipo=()=>page.evaluate(()=>localStorage.getItem("pokerun-builder-team-pokemon-z"));
  const antes=await equipo();
  await page.getByRole("button",{name:"Recomendar equipo"}).click();
  const panel=page.getByRole("region",{name:"Equipo recomendado"});
  await expect(panel.getByRole("listitem")).toHaveCount(6);
  await expect(panel).toContainText("Banquillo");
  await expect(panel.getByRole("list")).toContainText(/Nv\. [0-9]/);
  await expect(panel.getByRole("list")).not.toContainText(/MT[0-9]/);
  expect(await equipo()).toBe(antes);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test("Nuzlocke excluye pérdidas",async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem("guia:nuzlocke:activo:v1","1");
    localStorage.setItem("guia:nuzlocke:capturas:v1",JSON.stringify([["ruta 1","capturado","Gastly"],["ruta 2","perdido","Krabby"]]));
  });
  await page.goto("/guia");
  await page.getByRole("tab",{name:"Simulador"}).click();
  await page.getByRole("button",{name:"Recomendar equipo"}).click();
  const panel=page.getByRole("region",{name:"Equipo recomendado"});
  await expect(panel).toContainText("Gastly");
  await expect(panel).not.toContainText("Krabby");
});

test("Gastly solo recibe la sugerencia MT30 si está marcada, incluso sin red",async({page,context})=>{
  await page.setViewportSize({width:360,height:740});
  await page.goto("/guia");
  await page.evaluate(()=>localStorage.setItem("guia:capturas:v1",JSON.stringify(["Gastly"])));
  await page.getByRole("button",{name:"Sin conexión",exact:true}).click();
  await page.getByRole("button",{name:/^Descargar Guía/}).click();
  await expect(page.getByText(/Guía y mapa disponibles/)).toBeVisible({timeout:30000});
  await context.setOffline(true);
  for(const marcada of [false,true]){
    await page.evaluate(valor=>localStorage.setItem("pokemon-z-guia-progreso-mts:v2",
      JSON.stringify(valor?["mt-1cd8c32dc7f7415fb39273c3cc5864b2"]:[])),marcada);
    await page.reload();
    await page.getByRole("button",{name:"Ver",exact:true}).click({timeout:6000});
    await page.getByRole("tab",{name:"Simulador"}).click();
    await page.getByRole("button",{name:"Recomendar equipo"}).click();
    const panel=page.getByRole("region",{name:"Equipo recomendado"});
    await expect(panel).toContainText("Gastly");
    if(marcada) await expect(panel.getByRole("list")).toContainText("Bola Sombra MT30");
    else await expect(panel).not.toContainText("Bola Sombra");
  }
});
