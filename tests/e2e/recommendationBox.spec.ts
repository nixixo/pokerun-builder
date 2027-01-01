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

for(const width of [360,1280]) test("Reemplazo confirmado conserva las fichas de la caja a "+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.addInitScript(()=>{
    localStorage.setItem("pokerun-builder-active-pokedex","pokemon-z");
    localStorage.setItem("pokerun-builder-rec-box-z","1");
    const names=["Gastly","Pikachu","Charizard","Gengar","Lapras","Scizor"];
    const make=(name:string,stat:number)=>({name,isFake:false,types:["electric"],abilities:["Levitación"],
      stats:{HP:stat,ATK:stat,DEF:stat,"SP.ATK":stat,"SP.DEF":stat,SPE:stat},
      moves:Array.from({length:4},()=>({name:"",category:"Special",type:null}))});
    const team=names.map((name,i)=>make(name,i===0?10:90));
    localStorage.setItem("pokerun-builder-team-pokemon-z",JSON.stringify(team));
    localStorage.setItem("guia:capturas:v1",JSON.stringify([...names,"Krabby"]));
    localStorage.setItem("guia:reservas:v1",JSON.stringify({"n:6":{...make("Krabby",55),heldItem:"Globo Helio"}}));
  });
  await page.goto("/");
  const panel=page.locator(".pokedex-panel").filter({has:page.getByRole("group",{name:"Origen de recomendaciones"})}).last();
  await expect(panel).toContainText("Reemplazos para");
  const swap=panel.getByRole("button",{name:"Reemplazar a Gastly por Krabby"});
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("pokerun-builder-team-pokemon-z")!));
  const before=await read();
  page.once("dialog",d=>d.dismiss());
  await swap.click();
  expect(await read()).toEqual(before);
  page.once("dialog",d=>d.accept());
  await swap.click();
  await expect.poll(async()=> (await read())[0].name).toBe("Krabby");
  const after=await read();
  expect(after[0].heldItem).toBe("Globo Helio");
  expect(after.slice(1).map((s:{name:string})=>s.name)).toEqual(before.slice(1).map((s:{name:string})=>s.name));
  const reserves=await page.evaluate(()=>JSON.parse(localStorage.getItem("guia:reservas:v1")!));
  expect(reserves["n:0"].name).toBe("Gastly");
  expect(reserves["n:6"]).toBeUndefined();
});
