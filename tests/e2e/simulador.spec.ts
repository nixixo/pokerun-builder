import { expect, test } from "@playwright/test";

for (const width of [360,1280]) {
  test("Equipo de Pokémon Z y simulador de Merlot a " + width,async({page,context})=>{
    test.setTimeout(55000);
    await page.setViewportSize({width,height:760});
    await page.addInitScript(()=>{
      if(localStorage.getItem("pokerun-builder-team-pokemon-z")) return;
      localStorage.setItem("pokerun-builder-active-pokedex","pokemon-z");
      const slots = [
        ["Magcargo",["fire","rock"],["Baba","Cuerpo Llama"],"Armadura Frágil","Lanzallamas"],
        ["Crobat",["poison","flying"],["Francotirador"],"Allanamiento","Acróbata"],
        ["Gastly",["ghost","poison"],["Levitación"],null,"Bola Sombra"],
        ["Gyarados",["water","flying"],["Intimidación","Brutalidad"],"Autoestima","Cascada"],
        ["Krabby",["water"],["Caparazón"],null,"Burbuja"],
        ["Chespin",["grass"],["Espesura"],null,"Látigo Cepa"],
      ];
      localStorage.setItem("pokerun-builder-team-pokemon-z",JSON.stringify(
        slots.map(([name,types,abilities,hiddenAbility,move])=>({name,types,abilities,hiddenAbility,isFake:false,
          moves:Array.from({length:4},(_,i)=>({name:i?"":move,category:"Physical",type:null}))}))));
    });
    await page.goto("/");
    const habilidad=page.getByLabel("Habilidad activa · Magcargo · 1");
    const objeto=page.getByLabel("Objeto equipado · Magcargo · 1");
    await habilidad.selectOption("Armadura Frágil",{timeout:7000});
    await expect(page.getByLabel("Habilidad activa · Gastly · 3")).toHaveValue("Levitación");
    await objeto.click();
    await page.getByLabel("Buscar objeto",{exact:true}).fill("cinta fuerte");
    await page.getByRole("dialog").getByRole("button",{name:"Cinta Fuerte",exact:true}).click();
    await page.goto("/guia");
    if(width===360) {
      await page.getByRole("button",{name:"Sin conexión",exact:true}).click();
      await page.getByRole("button",{name:/^Descargar Guía/}).click();
      await expect(page.getByText(/Guía y mapa disponibles/)).toBeVisible({timeout:25000});
      await context.setOffline(true);
      await page.reload();
    }
    await page.getByRole("button",{name:"Ficha 1 · Magcargo",exact:true}).click();
    await expect(habilidad).toHaveValue("Armadura Frágil");
    await expect(objeto).toContainText("Cinta Fuerte");
    await habilidad.selectOption("Baba");
    await objeto.click();
    await page.getByLabel("Buscar objeto",{exact:true}).fill("vidasfera");
    await page.getByRole("dialog").getByRole("button",{name:"Vidasfera",exact:true}).click();
    const buscar=page.getByLabel("Buscar en toda la guía");
    await buscar.fill("Capitán Merlot");
    await buscar.press("Enter");
    await expect(page.locator("#guide-zone-detail")).toContainText("Capitán Merlot");
    if(width===360) await page.getByRole("button",{name:"Ver",exact:true}).click();
    await page.getByRole("tab",{name:"Simulador"}).click();
    const panel=page.getByRole("tabpanel",{name:"Simulador"});
    await expect(panel).toContainText("Equipo de Pokémon Z · Nv. 29");
    await expect(panel.getByRole("button",{name:"Rival en campo · Gogoat · Nv. 28"})).toBeVisible();
    await panel.getByRole("button",{name:"Tu equipo",exact:true}).click();
    const opciones=panel.getByRole("group",{name:"Pokémon de tu equipo"}).getByRole("button");
    await expect(opciones).toHaveCount(6);
    await opciones.nth(1).click();
    await expect(panel.getByRole("button",{name:/Tu Pokémon en campo · Crobat/})).toBeVisible();
    await opciones.first().click();
    await expect(panel).toContainText("Acometida");
    await expect(panel.locator("h4")).toHaveCount(3);
    for (const name of ["Daño que puedes hacer","Daño que podrías recibir"]) {
      const grupo = panel.getByRole("group",{name});
      await expect(grupo).toBeVisible();
      expect(await grupo.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    }
    const golpe=panel.locator("p").filter({hasText:/^Terratemblor/}).first();
    await expect(golpe).toContainText("×4");
    const anterior=await golpe.textContent();
    await panel.getByText("Condiciones del combate",{exact:true}).click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await panel.getByText("Habilidades y objetos considerados").click();
    const efectos=panel.locator("details").filter({hasText:"Habilidades y objetos considerados"}).last();
    await expect(efectos.getByText("Vidasfera",{exact:true})).toBeVisible();
    await expect(efectos.locator("img[src*=item], svg.lucide-package").first()).toBeVisible();
    await panel.getByText("Habilidades y objetos considerados").click();
    await panel.getByRole("combobox",{name:"Terreno",exact:true}).selectOption("grass",{timeout:5000});
    await expect(golpe).not.toHaveText(anterior!);
    await panel.getByLabel("PS de Gogoat").press("Home");
    await expect(panel).toContainText("Gogoat 1 %");
    await panel.getByText("Comparar ataques y ver efectos").click();
    await expect(panel).toContainText("Campo de hierba");
    await panel.getByText("Comparar ataques y ver efectos").click();
    await panel.getByText("Restablecer condiciones").click();
    await expect(golpe).toHaveText(anterior!);
    await panel.getByText("Condiciones del combate",{exact:true}).click();
    await panel.getByText("Primer turno tras entrar",{exact:true}).click();
    await expect(panel.getByLabel("Primer turno tras entrar")).not.toBeChecked();
    await expect(golpe).not.toHaveText(anterior!);
    await panel.getByText("Comparar cambios y riesgos").click();
    await expect(panel.locator("details[open]").getByText("Crobat",{exact:true}).first()).toBeVisible();
    await expect(panel).toContainText("Inmune");
    await expect(panel).toContainText("Tumba Rocas");
    await panel.getByRole("button",{name:"Planes",exact:true}).click();
    await expect(panel.getByText("Tres planes de apertura")).toBeVisible();
    await panel.getByRole("button",{name:"Reservas",exact:true}).click();
    await expect(panel.getByText("A quién reservar")).toBeVisible();
    await panel.getByRole("button",{name:"Cruce",exact:true}).click();
    await panel.getByRole("button",{name:/Rival en campo/}).click();
    await panel.getByRole("group",{name:"Pokémon del rival"}).getByRole("button").nth(2).click();
    await expect(panel).toContainText("Pedante");
    await expect(panel.getByLabel("Primer turno tras entrar")).toBeChecked();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await context.setOffline(false);
    await page.goto("/");
    await expect(habilidad).toHaveValue("Baba");
    await expect(objeto).toContainText("Vidasfera");
  });
}

test("captura real, objeto y habilidad persisten al evolucionar y se limpian al descartar", async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/guia");
  await page.locator('[data-category="pokemon"]').click();
  await page.getByLabel("Capturar Krabby",{exact:true}).click();
  await page.getByRole("button",{name:"Ficha 1 · Krabby",exact:true}).click();
  await page.getByLabel("Habilidad activa · Krabby · 1").selectOption("Brutalidad");
  await page.getByLabel("Objeto equipado · Krabby · 1").click();
  await page.getByLabel("Buscar objeto",{exact:true}).fill("baya ziuela");
  await page.getByRole("dialog").getByRole("button",{name:"Baya Ziuela",exact:true}).click();
  await page.getByRole("button",{name:/Evolucionar a Kingler/i}).click();
  await expect(page.getByLabel("Habilidad activa · Kingler · 1")).toHaveValue("Brutalidad");
  await expect(page.getByLabel("Objeto equipado · Kingler · 1")).toContainText("Baya Ziuela");
  await page.goto("/");
  await expect(page.getByLabel("Habilidad activa · Kingler · 1")).toHaveValue("Brutalidad");
  await page.getByLabel("Objeto equipado · Kingler · 1").click();
  await page.getByRole("dialog").getByRole("button",{name:"Sin objeto"}).click();
  await page.goto("/guia");
  await page.getByRole("button",{name:"Ficha 1 · Kingler",exact:true}).click();
  await expect(page.getByLabel("Objeto equipado · Kingler · 1")).toContainText("Sin objeto");
  page.once("dialog",d=>d.accept());
  await page.getByRole("button",{name:"Descartar",exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem("pokerun-builder-team-pokemon-z")!)[0].activeAbility)).toBeUndefined();
});

test("una captura antigua usa las habilidades de la versión 2.19 sin reescribir la partida",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("pokerun-builder-team-pokemon-z",JSON.stringify(
    Array.from({length:6},(_,i)=>({name:i?"":"Seedot",types:["grass"],abilities:["Espesura"],isFake:false,
      moves:Array.from({length:4},()=>({name:"",category:"Physical"}))})))));
  await page.goto("/guia");
  await page.getByRole("button",{name:"Ficha 1 · Seedot",exact:true}).click();
  const selector=page.getByLabel("Habilidad activa · Seedot · 1");
  await expect(selector).toContainText("Surcavientos");
  await expect(selector).not.toContainText("Espesura");
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("pokerun-builder-team-pokemon-z")!)[0].abilities)).toEqual(["Espesura"]);
});

test("Melia mantiene el campo y permite elegir a Fennekin sin titulares", async({page})=>{
  await page.setViewportSize({width:360,height:760});
  await page.addInitScript(()=>localStorage.setItem("pokemon-z-guia-inicial","Chespin"));
  await page.goto("/guia");
  await page.getByRole("button",{name:"Ver",exact:true}).click();
  await page.getByRole("tab",{name:"Simulador"}).click();
  const panel=page.getByRole("tabpanel",{name:"Simulador"});
  await panel.getByRole("button",{name:"Usar Fennekin · Nv. 7"}).click();
  await expect(panel.getByRole("button",{name:"Rival en campo · Fennekin · Nv. 7"})).toBeVisible();
  await expect(panel.getByText("Fuego").first()).toBeVisible();
  await expect(panel.getByText("Equipo vacío")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
