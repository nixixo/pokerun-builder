import { test, expect } from "@playwright/test";
for (const width of [390,1280]) test("La receta abre la pesca de Ultraentes a " + width, async ({page,context}) => {
  await page.setViewportSize({width,height:844});
  await page.goto("/guia");
  const search=page.getByLabel("Buscar en toda la guía");
  await expect(search).toBeVisible();
  await context.setOffline(true);
  await search.fill("llave mercurica");
  await page.getByRole("button",{name:"Polvo de Hueso",exact:true}).click();
  await page.getByRole("button").filter({hasText:"Nihilego"}).filter({hasText:/Lugar Misterioso/i}).first().click();
  await expect(page.locator("#guide-zone-detail h2").first()).toContainText(/Lugar Misterioso/i);
  await expect(page.getByLabel("Capturar Blacephalon",{exact:true})).toBeVisible();
  expect(await page.evaluate(()=> document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
