import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("https://**/*", (route) => route.abort());
});

test("el aviso tiene fade de entrada y salida incluso con movimiento reducido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/guia");
  await page.getByRole("button", { name: "Capturar Krabby", exact: true }).click();
  const aviso = page.getByRole("status").locator("div");
  await expect(aviso).toContainText("Krabby añadido");
  const opacidades = await aviso.evaluate((element) => {
    const animations = element.getAnimations();
    const entrada = animations.find((animation) => animation.effect?.getTiming().delay === 0)!;
    const salida = animations.find((animation) => animation.effect?.getTiming().delay === 2800)!;
    if (entrada.effect?.getTiming().duration !== 500 || salida.effect?.getTiming().duration !== 500) {
      throw new Error("Los fades deben durar 500 ms.");
    }
    animations.forEach((animation) => animation.pause());
    const valores = [];
    for (const tiempo of [0, 250, 800, 3050]) {
      animations.forEach((animation) => { animation.currentTime = tiempo; });
      valores.push(Number(getComputedStyle(element).opacity));
    }
    animations.forEach((animation) => animation.play());
    return valores;
  });
  expect(opacidades[0]).toBe(0);
  expect(opacidades[1]).toBeGreaterThan(0);
  expect(opacidades[1]).toBeLessThan(1);
  expect(opacidades[2]).toBe(1);
  expect(opacidades[3]).toBeGreaterThan(0);
  expect(opacidades[3]).toBeLessThan(1);
  await expect(page.getByRole("status")).toBeEmpty({ timeout: 5000 });
});

test("guardar un objeto muestra el marcador aunque la zona no esté visitada", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("guia:lastZoneIndex", "5"));
  await page.goto("/guia");
  await expect(page.getByRole("button", { name: "Marcar visitada", exact: true })).toBeVisible();
  const guardar = page.getByRole("region",{name:"Objetos",exact:true}).getByRole("button", { name: /^Guardar pendiente:/ }).first();
  await guardar.click();
  const lateral = page.locator("aside");
  for (const modo of ["Historia", "Zonas"]) {
    await lateral.getByRole("button", { name: modo, exact: true }).click();
    const fila = lateral.getByRole("button", { name: /Cueva Grisalla/ });
    await expect(fila.getByRole("img", { name: /Pendientes:.*Pendientes guardados/ })).toBeVisible();
  }
  await page.reload();
  await expect(lateral.getByRole("img", { name: /Pendientes:.*Pendientes guardados/ })).toBeVisible();
  await guardar.click();
  await expect(lateral.getByRole("img", { name: /Pendientes:.*Pendientes guardados/ })).toHaveCount(0);
});

test("la cabecera pliega Nuzlocke y conserva el filtro de resueltas", async ({ page }) => {
  await page.goto("/guia");
  const panel = page.locator('details[aria-label="Capturas Nuzlocke"]');
  await panel.getByRole("switch", { name: "Modo Nuzlocke" }).locator("..").click();
  await panel.getByRole("checkbox", { name: "Mostrar también las resueltas" }).locator("..").click();
  await panel.locator("summary").click();
  await expect(panel).not.toHaveAttribute("open");
  await page.reload();
  await expect(panel).not.toHaveAttribute("open");
  await panel.locator("summary").click();
  await expect(panel.getByRole("switch")).toBeChecked();
  await expect(panel.getByRole("checkbox", { name: "Mostrar también las resueltas" })).toBeChecked();
});

test("capturar añade datos completos al Builder y resuelve la localidad Nuzlocke", async ({ page }) => {
  await page.goto("/guia");
  const panel = page.locator('details[aria-label="Capturas Nuzlocke"]');
  await panel.getByRole("switch").locator("..").click();
  await page.getByRole("button", { name: "Capturar Krabby", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Krabby añadido");
  await expect(page.getByRole("status")).toBeEmpty({ timeout: 5000 });
  const team = await page.evaluate(() => JSON.parse(localStorage.getItem("pokerun-builder-team-pokemon-z")!));
  expect(team).toHaveLength(6);
  expect(team[0].name).toBe("Krabby");
  expect(team[0].types).toContain("water");
  expect(team[0].learnableMoves.length).toBeGreaterThan(0);
  expect(team[0].stats.HP).toBeGreaterThan(0);
  expect(team.slice(1).every((slot: { name: string }) => !slot.name)).toBe(true);
  await panel.getByRole("checkbox", { name: "Mostrar también las resueltas" }).locator("..").click();
  await expect(panel.getByRole("combobox", { name: "Estado de captura en Pueblo Lienzo", exact: true })).toHaveValue("capturado");
  await expect(page.getByRole("button", { name: "Capturar Shellder", exact: true })).toBeDisabled();
  await page.goto("/");
  await expect(page.locator('[data-slot-idx="0"]')).toContainText("Krabby");
});

test("un equipo lleno conserva sus miembros y permite registrar una captura perdida", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("capture-seed")) return;
    const team = Array.from({ length: 6 }, () => ({
      name: "Pikachu", isFake: false, types: ["electric"],
      moves: Array.from({ length: 4 }, () => ({ name: "", category: "Physical", type: null })),
    }));
    localStorage.setItem("pokerun-builder-team-pokemon-z", JSON.stringify(team));
    sessionStorage.setItem("capture-seed", "1");
  });
  await page.goto("/guia");
  const panel = page.locator('details[aria-label="Capturas Nuzlocke"]');
  await panel.getByRole("switch").locator("..").click();
  await page.getByRole("button", { name: "Capturar Krabby", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Equipo completo");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pokerun-builder-team-pokemon-z")!).every((slot: { name: string }) => slot.name === "Pikachu"))).toBe(true);
  await panel.getByRole("checkbox", { name: "Mostrar también las resueltas" }).locator("..").click();
  const state = panel.getByRole("combobox", { name: "Estado de captura en Pueblo Lienzo", exact: true });
  await state.selectOption("pendiente");
  await page.getByRole("button", { name: "Marcar captura perdida", exact: true }).click();
  await expect(state).toHaveValue("perdido");
  await page.reload();
  await expect(state).toHaveValue("perdido");
});
