import { test, expect } from "@playwright/test";

for (const width of [360,1280]) test("Mi caja usa capturas, excluye bajas y titulares a "+width, async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.addInitScript(()=>{
    localStorage.setItem("pokerun-builder-active-pokedex","pokemon-z");
    const team=Array.from({length:6},()=>({
      name:"Emolga",isFake:false,types:["electric","flying"],abilities:["Elec. Estática"],
      stats:{HP:55,ATK:75,DEF:60,"SP.ATK":75,"SP.DEF":60,SPE:103},
      moves:Array.from({length:4},()=>({name:"",category:"Special",type:null})),
    }));
    localStorage.setItem("pokerun-builder-team-pokemon-z",JSON.stringify(team));
    localStorage.setItem("guia:capturas:v1",JSON.stringify(["Chespin","Emolga","Chespin"]));
    localStorage.setItem("guia:nuzlocke:capturas:v1",JSON.stringify([
      ["ruta 1","perdido","Gengar"],["manual:test","capturado","Krabby"],["ruta 2","capturado","Emolga"]
    ]));
  });
  await page.goto("/");
  const group=page.getByRole("group",{name:"Origen de recomendaciones"});
  const source=group.getByRole("button",{name:"Mi caja"});
  const panel=page.locator(".pokedex-panel").filter({has:group}).last();
  await source.click();
  await expect(panel.getByText("Chespin",{exact:true}).first()).toBeVisible();
  await expect(source).toHaveText(/1$/);
  await page.evaluate(()=>localStorage.setItem("guia:nuzlocke:activo:v1","1"));
  await page.reload();
  await expect(source).toHaveAttribute("aria-pressed","true");
  await expect(source).toHaveText(/1$/);
  await expect(panel.getByText("Krabby",{exact:true}).first()).toBeVisible();
  await expect(panel.getByText("Gengar",{exact:true})).toHaveCount(0);
  await expect(panel.getByText("Chespin",{exact:true})).toHaveCount(0);
  expect(await group.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await group.getByRole("button",{name:"Pokédex"}).click();
  await expect(source).toHaveAttribute("aria-pressed","false");
});
