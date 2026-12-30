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

for(const width of [360,1280]) test("Plan por rival compara titulares importados y suplentes sin incluir bajas a "+width,async({page})=>{
  await page.setViewportSize({width,height:780});
  await page.addInitScript(()=>{
    localStorage.setItem("guia:nuzlocke:activo:v1","1");
    const capturas=["Magikarp","Feebas","Caterpie","Weedle","Metapod","Kakuna","Wurmple"];
    localStorage.setItem("guia:nuzlocke:capturas:v1",JSON.stringify([
      ...capturas.map((n,i)=>["ruta "+i,"capturado",n]),["ruta 10","perdido","Krabby"]
    ]));
    localStorage.setItem("pokerun-builder-team-pokemon-z",JSON.stringify(Array.from({length:6},(_,i)=>({
      name:["Gyarados","Gastly","Krabby"][i] ?? "",types:[["water","flying"],["ghost","poison"],["water"]][i] ?? ["",""],
      isFake:false,moves:Array.from({length:4},(_,j)=>({name:i===0 && j===0?"Cascada":"",category:"Physical",type:null}))
    }))));
  });
  await page.goto("/guia");
  const buscar=page.getByLabel("Buscar en toda la guía");
  await buscar.fill("Regente Loto");
  await buscar.press("Enter");
  await expect(page.locator("#guide-zone-detail")).toContainText("Regente Loto");
  if(width===360) await page.getByRole("button",{name:"Ver",exact:true}).click();
  await page.getByRole("tab",{name:"Simulador"}).click();
  await page.getByRole("button",{name:"Recomendar equipo"}).click();
  const panel=page.getByRole("region",{name:"Equipo recomendado"});
  await expect(panel).toContainText("2 titulares y 7 suplentes");
  await expect(panel.getByRole("listitem")).toHaveCount(6);
  await expect(panel.getByRole("list")).toContainText("Titular");
  const plan=panel.getByRole("region",{name:"Plan por rival"});
  await plan.locator("summary").first().click();
  await expect(plan.getByText("Quién puede entrar").first()).toBeVisible();
  await plan.getByText("Comparar los 9 candidatos").first().click();
  await expect(plan).toContainText("Titular 1");
  await expect(plan).toContainText("Titular 2");
  await expect(plan).not.toContainText("Krabby");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

for(const width of [360,1280]) test("Reforzar un cruce y deshacer sin editar la partida a "+width,async({page,context})=>{
  await page.setViewportSize({width,height:780});
  await page.addInitScript(()=>{
    localStorage.setItem("guia:capturas:v1",JSON.stringify(["Gyarados","Chesnaught","Porygon2","Pikachu","Raichu","Gengar","Luxray","Zapdos","Jolteon","Magnezone","Electivire","Rotom","Manectric","Rhyperior","Tyranitar","Dragonite","Weavile","Gardevoir","Starmie","Metagross","Lucario","Scizor","Salamence","Garchomp","Alakazam"]));
  });
  await page.goto("/guia");
  if(width===360){
    await page.getByRole("button",{name:"Sin conexión",exact:true}).click();
    await page.getByRole("button",{name:/^Descargar Guía/}).click();
    await expect(page.getByText(/Guía y mapa disponibles/)).toBeVisible({timeout:30000});
    await context.setOffline(true);
    await page.reload();
  }
  const buscar=page.getByLabel("Buscar en toda la guía");
  await buscar.fill("Regente Loto");
  await buscar.press("Enter");
  await expect(page.locator("#guide-zone-detail")).toContainText("Regente Loto");
  if(width===360) await page.getByRole("button",{name:"Ver",exact:true}).click();
  await page.getByRole("tab",{name:"Simulador"}).click();
  await page.getByRole("button",{name:"Recomendar equipo"}).click();
  const panel=page.getByRole("region",{name:"Equipo recomendado"});
  const real=()=>page.evaluate(()=>localStorage.getItem("pokerun-builder-team-pokemon-z"));
  const antes=await real();
  const nombres=panel.getByRole("listitem").locator("strong:first-of-type");
  await expect(nombres).toHaveCount(6);
  const inicial=await nombres.allTextContents();
  const plan=panel.getByRole("region",{name:"Plan por rival"});
  await plan.locator("summary").first().click();
  await plan.getByRole("button",{name:/Buscar refuerzo contra Honchkrow/}).click({timeout:5000});
  const confirmar=plan.getByRole("button",{name:"Aplicar solo al plan"});
  await expect(confirmar).toBeVisible();
  expect(await nombres.allTextContents()).toEqual(inicial);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await confirmar.click();
  await expect(nombres).toHaveCount(6);
  expect((await nombres.allTextContents()).filter((n,i)=>n!==inicial[i])).toHaveLength(1);
  expect(await real()).toBe(antes);
  await panel.getByRole("button",{name:"Deshacer cambio"}).click();
  expect(await nombres.allTextContents()).toEqual(inicial);
});
