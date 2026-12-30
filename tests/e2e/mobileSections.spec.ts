import { test, expect } from "@playwright/test";

test("las categorías móviles son exclusivas y conservan las marcas al redimensionar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("https://**/*", (route) => route.abort());
  await page.addInitScript(() => localStorage.setItem("guia:lastZoneIndex", "16"));
  await page.goto("/guia");
  const nav = page.getByRole("navigation", { name: "Contenido de esta zona" });
  const pokemon = nav.getByRole("button", { name: /^Pokémon/ });
  const objects = nav.getByRole("button", { name: /^Objetos/ });
  const machines = nav.getByRole("button", { name: /^MTs/ });
  await expect(pokemon).toHaveAttribute("aria-expanded", "false");
  await expect(pokemon).toContainText("15 disponibles");
  await expect(page.getByRole("button", { name: "Capturar Lillipup", exact: true })).toBeHidden();
  await pokemon.click();
  await expect(page.getByRole("button", { name: "Capturar Lillipup", exact: true })).toBeVisible();
  const details = page.getByRole("region", { name: "Pokémon salvajes", exact: true }).locator("details").first();
  await expect(details).not.toHaveAttribute("open");
  await details.locator("summary").click();
  await expect(details).toHaveAttribute("open");
  await objects.click();
  await expect(pokemon).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("region", { name: "Objetos", exact:true }).getByRole("button", { name: /^Guardar pendiente:/ }).first().click();
  await expect(objects).toContainText("1 pendiente");
  await machines.click();
  const check = page.getByRole("region", { name: "MTs", exact: true }).getByRole("checkbox");
  await check.locator("..").click();
  await expect(machines).toContainText("1/1 conseguidas");
  await page.getByRole("button", { name: "Cerrar MTs y volver a categorías", exact: true }).click();
  await expect(machines).toBeFocused();
  await expect(machines).toHaveAttribute("aria-expanded", "false");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(nav).toBeHidden();
  await expect(check).toBeChecked();
  await expect(page.getByRole("button", { name: "Capturar Lillipup", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/mobile-zone-categories.png" });
});

test("la búsqueda abre su categoría y el combate móvil se puede desplegar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/guia");
  const expand = page.getByRole("button", { name: "Ver", exact: true });
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await expand.click();
  await expect(page.getByRole("button", { name: "Plegar", exact: true })).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("textbox", { name: "Buscar en toda la guía" }).fill("MT60");
  await page.getByRole("button").filter({ hasText: "MT60" }).first().click();
  await expect(page.getByRole("navigation", { name: "Contenido de esta zona" }).getByRole("button", { name: /^MTs/ })).toHaveAttribute("aria-expanded", "true");
});

test("La cabecera y las estadísticas se adaptan al girar el móvil y en escritorio", async ({page}) => {
  await page.route("https://**/*", route => route.abort());
  await page.goto("/guia");
  const buscar = page.getByLabel("Buscar en toda la guía");
  await expect(buscar).toBeVisible();
  for(const [width,height] of [[320,640],[390,844],[844,390],[1280,800]]) {
    await page.setViewportSize({width,height});
    const cabecera = page.locator("header").first();
    const controles = cabecera.locator("h1, input, button, a");
    await expect.poll(()=>controles.evaluateAll(nodos=>{
      const cajas=nodos.map(n=>n.getBoundingClientRect()).filter(r=>r.width>0);
      return cajas.every((a,i)=>a.left>=0 && a.right<=innerWidth+1 &&
        cajas.slice(i+1).every(b=>a.bottom<=b.top || b.bottom<=a.top || a.right<=b.left || b.right<=a.left));
    })).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const ver=page.getByRole("button",{name:"Ver",exact:true});
    if(width<768 && await ver.isVisible()) await ver.click();
    const stats=page.getByRole("tabpanel",{name:"Rival",exact:true}).getByRole("button",{name:/^Estadísticas de/}).first();
    await expect(stats).toBeVisible();
    if(width<768) await stats.click();
    else await stats.press("Enter");
    const dialog=page.getByRole("dialog",{name:/^Estadísticas de/});
    await expect(dialog).toContainText("Velocidad");
    await dialog.getByRole("button",{name:"Cerrar información"}).click();
    await expect(dialog).toBeHidden();
  }
});

test("La lista de zonas sigue visible al recorrer una ruta larga", async ({page})=>{
  await page.route("https://**/*",route=>route.abort());
  await page.addInitScript(()=>localStorage.setItem("guia:lastZoneIndex","16"));
  await page.goto("/guia");
  for(const [width,height] of [[844,390],[1280,800]]) {
    await page.setViewportSize({width,height});
    const objetos=page.getByRole("region",{name:"Objetos",exact:true});
    await objetos.evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));
    await expect(page.locator("aside")).toBeInViewport({ratio:0.95});
  }
});
