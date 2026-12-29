import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test("Visitas, capturas, Lente y dificultad de F3 a " + width, async ({page}) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route("https://**/*", r => r.fulfill({
      contentType: "image/svg+xml", headers: {"Access-Control-Allow-Origin":"*"},
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="16"><rect width="16" height="16" fill="red"/></svg>',
    }));
    await page.addInitScript(() => {
      if (sessionStorage.seed) return;
      sessionStorage.seed = "1";
      localStorage.setItem("guia:lastModo", "zonas");
      localStorage.setItem("pokerun-builder-team-pokemon-z", JSON.stringify(Array.from({length:6}, () => ({
        name:"Pikachu", isFake:false, types:["electric"],
        moves:Array.from({length:4},()=>({name:"",category:"Physical",type:null})),
      }))));
    });
    await page.goto("/guia");
    const search = page.getByLabel("Buscar en toda la guía");
    const detail = page.locator("#guide-zone-detail");
    const buscar = async (text: string) => { await search.fill(text); await search.press("Enter"); };
    const abrir = async () => {
      if (width < 768) await page.getByRole("button",{name:"Ver",exact:true}).click();
    };
    await buscar("Taller Quemado");
    await expect(detail.getByText("Alquimista Azoth Wolfram", {exact:true})).toBeVisible();
    if (width < 768) await page.locator('[data-category="pokemon"]').click();
    await page.getByLabel("Capturar Magmar",{exact:true}).first().click();
    await expect(page.getByRole("status")).toContainText("Equipo completo");
    await detail.getByText(/Continuar la historia/).click();
    await expect(detail.locator("h2").first()).toContainText(/Novarte.*2/i);
    await page.reload();
    await expect(detail.locator("h2").first()).toContainText(/Novarte.*2/i);
    await abrir();
    await detail.getByRole("tab",{name:"Banquillo"}).click();
    const banco = detail.getByRole("tabpanel",{name:"Banquillo"});
    await expect(banco).toContainText(/Fuego tiene ventaja contra Galvantula/);
    await expect(banco).toContainText(/Baya Caoca de Ariados reduce a la mitad el primer golpe de Fuego/);
    await expect(banco.locator('img[alt="Magmar"]')).toHaveAttribute("src",/^data:image\/png/);
    await buscar("Regente F3");
    await expect(detail.getByText("Regente F3",{exact:true}).first()).toBeVisible();
    await abrir();
    const nivel = page.getByLabel("Interruptores de F3");
    await expect(nivel).toHaveValue("0");
    await nivel.selectOption("1");
    await expect(detail.getByText("Super Mineral Evolutivo",{exact:true}).first()).toBeVisible();
    await nivel.selectOption("2");
    await expect(detail.getByText("Pincurchin",{exact:true}).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.reload();
    await abrir();
    await expect(nivel).toHaveValue("2");
    await buscar("Cruza las estanterías");
    await expect(detail.getByText(/Lente de la Verdad · Cruza/)).toBeVisible();
  });
}
