import { expect, test } from "@playwright/test";

for (const width of [360, 1280]) {
  test("Pestañas y ataques de Veneno a " + width, async ({page}) => {
    await page.setViewportSize({width, height: 760});
    await page.goto("/guia");
    const buscar = page.getByLabel("Buscar en toda la guía");
    await buscar.fill("Regente Belladona");
    await buscar.press("Enter");
    await expect(page.locator("#guide-zone-detail")).toContainText("Regente Belladona");
    if (width === 360) await page.getByRole("button",{name:"Ver",exact:true}).click();
    const tabs = page.getByRole("tablist",{name:"Combate importante"});
    const rival = page.getByRole("tabpanel",{name:"Rival",exact:true});
    await expect(tabs.getByRole("tab")).toHaveCount(6);
    for (const ataque of ["Bomba Lodo", "Carga Tóxica", "Colmillo Veneno", "Veneno X", "Puya Nociva"]) {
      await expect(rival.getByText(ataque,{exact:true})).toHaveCSS("color", "rgb(195, 138, 255)");
    }
    await tabs.getByRole("tab",{name:"Rival"}).press("ArrowRight");
    await expect(rival).toBeHidden();
    await expect(page.getByRole("tabpanel",{name:"Claves"})).toContainText("Puntos débiles");
    for (const name of ["Tu equipo", "Banquillo", "Qué atrapar", "Rival"]) {
      await tabs.getByRole("tab",{name}).click();
      await expect(page.getByRole("tabpanel",{name})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}
