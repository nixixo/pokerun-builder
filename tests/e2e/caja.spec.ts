import { test, expect } from "@playwright/test";

test("Caja de PC, búsqueda, intercambio, hueco libre y descarte",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route("https://**/*",route=>route.abort());
  await page.goto("/guia");
  await page.evaluate(()=>{
    localStorage.setItem("guia:capturas:v1",JSON.stringify(["Krabby",...Array(29).fill("Gastly"),"Chespin","Ralts"]));
    localStorage.setItem("pokerun-builder-team-pokemon-z",JSON.stringify(Array.from({length:6},(_,i)=>({
      name:i===0?"Krabby":"",types:["water"],isFake:false,heldItem:"Baya Ziuela",
      moves:Array.from({length:4},()=>({name:"",category:"Physical"}))
    }))));
  });
  await page.reload();
  const boton=(name:RegExp|string)=>page.getByRole("button",{name,exact:typeof name==="string"});
  await boton("Banquillo 31").click();
  await expect(boton(/^Reserva /)).toHaveCount(30);
  await boton("Caja siguiente").click();
  await expect(boton(/Reserva Ralts/)).toBeVisible();
  await page.getByLabel("Buscar en el banquillo").fill("ches");
  await boton(/Reserva Chespin/).click();
  await boton("Destino 1 · Krabby").click();
  await page.setViewportSize({width:844,height:390});
  const cambio=boton("Cambiar a Krabby por Chespin");
  await expect(cambio).toBeInViewport({ratio:0.99});
  await cambio.click();
  await expect(page.getByText("Chespin entró al puesto 1.")).toBeVisible();
  await page.getByLabel("Buscar en el banquillo").fill("Krabby");
  await boton(/Reserva Krabby/).click();
  await boton("Ver ficha").click();
  await expect(page.getByRole("dialog",{name:"Ficha de reserva"})).toContainText("Baya Ziuela");
  await boton("Volver a la caja").click();
  await boton("Destino 2 · Libre").click();
  await boton("Poner a Krabby en el puesto 2").click();
  await expect(page.getByText("Krabby entró al puesto 2.")).toBeVisible();
  await page.getByLabel("Buscar en el banquillo").fill("Gastly");
  await boton(/Reserva Gastly/).first().click();
  await boton("Ver ficha").click();
  page.once("dialog",d=>d.accept());
  await page.getByRole("dialog",{name:"Ficha de reserva"}).getByRole("button",{name:"Descartar"}).click();
  await expect(page.getByRole("dialog",{name:"Ficha de reserva"})).toHaveCount(0);
  await boton("Cerrar caja").click();
  await page.reload();
  await expect(boton("Banquillo 29")).toBeVisible();
  await boton("Ficha 2 · Krabby").click();
  await expect(page.getByLabel("Objeto equipado · Krabby · 2")).toContainText("Baya Ziuela");
});

for (const nuz of [false,true]) test("Alta manual sin red en caja vacía "+(nuz?"Nuzlocke":"normal"), async({page,context})=>{
  test.setTimeout(100000);
  if(nuz) await page.setViewportSize({width:360,height:640});
  await page.goto("/guia");
  const boton=(name:string)=>page.getByRole("button",{name,exact:true});
  await boton("Sin conexión").click();
  await page.getByRole("button",{name:/^Descargar Guía/}).click();
  await expect(page.getByText(/Guía y mapa disponibles/)).toBeVisible({timeout:60000});
  if(nuz) await page.evaluate(()=>localStorage.setItem("guia:nuzlocke:activo:v1","1"));
  await context.setOffline(true);
  await page.reload();
  await boton("Banquillo 0").click();
  await boton("Añadir Pokémon").click();
  const campo=page.getByLabel("Nombre del Pokémon",{exact:true});
  await campo.fill("zzzzzzzz");
  await expect(page.getByText("Sin coincidencias")).toBeVisible();
  await campo.fill("chespin");
  await expect(boton("Chespin")).toBeVisible();
  if(nuz) await boton("Chespin").tap();
  else await campo.press("Enter");
  await expect(page.getByText("Chespin se añadió al banquillo.")).toBeVisible();
  await page.reload();
  await boton("Banquillo 1").click();
  await expect(page.getByRole("button",{name:/Reserva Chespin/})).toBeVisible();
  if(nuz) expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("guia:nuzlocke:capturas:v1")!))).toEqual([[expect.stringMatching(/^manual:/),"capturado","Chespin"]]);
});

for (const [de, a, nivel, width] of [
  ["Banette", "Zippectre", 40, 360],
  ["Maushold", "Gourmaus", 38, 1280],
] as const) test("Evolución de Z en caja · " + de, async ({page}) => {
  await page.setViewportSize({width, height:800});
  await page.goto("/guia");
  await page.evaluate(nombre => localStorage.setItem("guia:capturas:v1", JSON.stringify([nombre])), de);
  await page.reload();
  const boton = (name:string) => page.getByRole("button", {name, exact:true});
  await boton("Banquillo 1").click();
  await page.getByRole("button", {name:new RegExp("Reserva " + de)}).click();
  await boton("Ver ficha").click();
  await boton("Evolucionar a " + a + " · Nv. " + nivel).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("guia:capturas:v1"))).toBe(JSON.stringify([a]));
  await page.reload();
  await boton("Banquillo 1").click();
  await expect(page.getByRole("button", {name:new RegExp("Reserva " + a)})).toBeVisible();
});
