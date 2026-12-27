import { test, expect } from "@playwright/test";

for (const [ua, paso] of [["Android Mobile Firefox/153.0", "Añadir automáticamente"], ["iPhone", "Compartir"], ["Android", "Añadir a pantalla de inicio"], ["Desktop", "Chrome o Edge"]]) {
  test("Instalación manual en " + ua, async ({page}) => {
    await page.setViewportSize({width: ua==="Desktop"?1280:375,height:800});
    await page.addInitScript(value => {
      Object.defineProperty(navigator, "userAgent", {get:()=>value});
      window.addEventListener("beforeinstallprompt", e=>{e.preventDefault();e.stopImmediatePropagation()});
    },ua);
    await page.goto("/guia");
    await page.getByLabel("Buscar en toda la guía").waitFor();
    await page.getByRole("button",{name:"Instalar app"}).click();
    const dialog = page.getByRole("dialog",{name:"Instalar PokéRun"});
    await expect(dialog).toContainText(paso);
    if (ua.includes("Firefox")) await expect(dialog).not.toContainText("Chrome");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await dialog.getByLabel("Cerrar").click();
    await expect(dialog).toBeHidden();
  });
}
test("La oferta del navegador se invoca una vez y se refleja la instalación",async({page})=>{
  await page.goto("/guia");
  await page.getByLabel("Buscar en toda la guía").waitFor();
  await page.evaluate(()=>{
    const event = Object.assign(new Event("beforeinstallprompt",{cancelable:true}),{
      prompt: async()=>{document.title="Instalador abierto";},
      userChoice:Promise.resolve({outcome:"accepted"}),
    });
    window.dispatchEvent(event);
  });
  await page.getByRole("button",{name:"Instalar app"}).click();
  await expect(page).toHaveTitle("Instalador abierto");
  await expect(page.getByText("✓ App instalada")).toBeVisible();
});
