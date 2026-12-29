import { expect, test } from "@playwright/test";

for (const mode of ["simple", "advanced"]) {
  test("El builder conserva el equipo al girar y plegar en modo " + mode, async ({page}) => {
    await page.addInitScript(view => {
      localStorage.setItem("pokerun-builder-active-pokedex", "pokemon-z");
      localStorage.setItem("pokerun-builder-view-mode", view);
      const team = ["Capsakid", "Emolga", "Deerling", "Slowpoke", "Thievul", "Golett"].map((name,i) => ({
        name, isFake:false, types:i === 1 ? ["electric","flying"] : ["grass"],
        abilities:i === 1 ? ["Elec. Estática","Energía Eólica"] : ["Clorofila","Insomnio"],
        hiddenAbility:"Zoquete", stats:{HP:50, ATK:50, DEF:50, "SP.ATK":50, "SP.DEF":50, SPE:50},
        moves:Array.from({length:4},(_,j)=>({name:j?"":"Rayo", category:"Special", type:j?null:"electric"}))
      }));
      localStorage.setItem("pokerun-builder-team-pokemon-z",JSON.stringify(team));
    }, mode);
    await page.goto("/");
    const cards = page.locator("[data-slot-idx]");
    await expect(cards.first()).toContainText("Capsakid");
    await expect(cards.nth(1)).toContainText("Energía Eólica");
    for (const width of [320,360,390,640,768,832,915,1024,1280,1440]) {
      await page.setViewportSize({width,height:width<600?760:360});
      await expect.poll(() => page.evaluate(() => {
        const overflowing = [...document.querySelectorAll("[data-slot-idx]")].filter(c=>c.scrollWidth>c.clientWidth+1);
        return [document.documentElement.scrollWidth-innerWidth,overflowing.length];
      }), {message:"Desbordamiento a "+width,timeout:2000}).toEqual([0,0]);
    }
    await page.setViewportSize({width:832,height:340});
    await page.getByRole("button",{name:"Plegar todos"}).click();
    await expect(cards.getByRole("button",{expanded:false})).toHaveCount(6);
    await cards.nth(1).getByRole("button",{name:/Emolga/}).click();
    await expect(page.getByLabel("Habilidad activa · Emolga · 2")).toBeVisible();
    await expect(cards.first().locator("input")).toHaveCount(0);
    await page.setViewportSize({width:360,height:740});
    await expect(cards.nth(1)).toContainText("Energía Eólica");
    await page.getByRole("button",{name:"Plegar todos"}).click();
    await page.getByRole("button",{name:"Expandir todos"}).click();
    await expect(cards.first()).toContainText("Clorofila");
  });
}

test("Puestos vacíos y contraste del buscador", async ({page}) => {
  await page.setViewportSize({width:360,height:740});
  await page.addInitScript(()=>localStorage.setItem("pokerun-builder-active-pokedex","pokemon-z"));
  await page.goto("/");
  const slot = page.locator('[data-slot-idx="0"]');
  await expect(slot).not.toContainText("Sin tipos");
  await expect(slot.locator("input")).toHaveCount(1);
  await slot.getByPlaceholder("Pokémon",{exact:true}).fill("pika");
  const opciones=page.locator("body > [data-move-dropdown] button");
  await expect(opciones.first()).toBeVisible();
  await expect(opciones.last()).toBeVisible();
  expect(await opciones.evaluateAll(items=>items.every(el=>{
    const canvas=document.createElement("canvas").getContext("2d")!;
    canvas.fillStyle=getComputedStyle(el).color;
    canvas.fillRect(0,0,1,1);
    return canvas.getImageData(0,0,1,1).data.slice(0,3).every(c=>c>220);
  }))).toBe(true);
});
