import {test,expect} from "@playwright/test";
import {readFileSync} from "node:fs";
import type { Zone } from "../../components/guia/types";
const zonas:Zone[]=JSON.parse(readFileSync("data-src/pokemon_z_guia.json","utf8"));
for(const ancho of [360,1280]) test("Dobles con Loto y con Crisanto a "+ancho,async({page,context})=>{
  await page.setViewportSize({width:ancho,height:800});
  await page.goto("/guia");
  await page.evaluate(()=>{
    const equipo=[["Gastly","ghost","poison","Bola Sombra"],["Gyarados","water","flying","Cascada"],["Pikachu","electric","","Rayo"]];
    localStorage.setItem("pokerun-builder-team-pokemon-z",JSON.stringify(Array.from({length:6},(_,i)=>{
      const [name,t,u,move]=equipo[i] ?? ["","","",""];
      return {name,types:[t,u],isFake:false,moves:Array.from({length:4},(_,j)=>({name:j?"":move,category:"Physical",type:null}))};
    })));
  });
  if(ancho===360){
    await page.getByRole("button",{name:"Sin conexión",exact:true}).click();
    await page.getByRole("button",{name:/^Descargar Guía/}).click();
    await expect(page.getByText(/Guía y mapa disponibles/)).toBeVisible({timeout:30000});
    await context.setOffline(true);
  }
  for(const z of [zonas.find(z=>z.entrenadores.some(t=>t.nombre==="Regente Loto"))!,zonas.find(z=>z.zona==="CHATEAU LANTO")!]){
    await page.evaluate(id=>localStorage.setItem("guia:lastZoneIndex:v2",id),z.id);
    await page.reload();
    if(ancho===360) await page.getByRole("button",{name:"Ver",exact:true}).click();
    await page.getByRole("tab",{name:"Simulador"}).click();
    const panel=page.getByRole("region",{name:"Combate doble"});
    await expect(panel).toContainText("Apertura ·");
    const campo=panel.getByRole("group",{name:"Campo de dobles"});
    await expect(campo.getByRole("img",{name:/^PS /})).toHaveCount(4);
    if(ancho===1280) await expect(campo.locator("img")).toHaveCount(4);
    const rivales=panel.getByRole("group",{name:"Rivales en campo"});
    await rivales.getByRole("button").nth(2).click();
    await expect(rivales.getByRole("button",{pressed:true})).toHaveCount(2);
    const elegido=await rivales.getByRole("button").nth(2).locator("span").filter({hasText:/./}).first().textContent();
    await expect(campo).toContainText(elegido!);
    if(z.zona==="CHATEAU LANTO") await expect(panel).toContainText("Crisanto aliado");
    else await expect(panel.getByRole("group",{name:"Tu apertura"}).getByRole("button",{pressed:true})).toHaveCount(2);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.getByRole("button",{name:"Individual",exact:true}).click();
    await expect(page.getByRole("button",{name:"Recomendar equipo"})).toBeVisible();
  }
});

test("Loto · proteger a Chesnaught y usar Chispazo con Porygon2",async({page})=>{
  await page.setViewportSize({width:360,height:780});
  await page.addInitScript(id=>{
    localStorage.setItem("guia:lastZoneIndex:v2",id);
    const equipo=[
      ["Chesnaught Z",["grass","ground"],["Bomba Germen","Puño Drenaje","Protección"]],
      ["Porygon2 Z",["normal","electric"],["Chispazo","Rayo"]]
    ] as const;
    localStorage.setItem("pokerun-builder-team-pokemon-z",JSON.stringify(Array.from({length:6},(_,i)=>{
      const [name,types,lista]=equipo[i] ?? ["",["",""],[]];
      return {name,types,isFake:false,moves:Array.from({length:4},(_,j)=>({name:lista[j]??"",category:"Physical",type:null}))};
    })));
  },zonas.find(z=>z.entrenadores.some(t=>t.nombre==="Regente Loto"))!.id);
  await page.goto("/guia");
  await page.getByRole("button",{name:"Ver",exact:true}).click();
  await page.getByRole("tab",{name:"Simulador"}).click();
  const plan=page.getByRole("region",{name:"Combate doble"}).locator("details").filter({hasText:"Proteger y atacar"});
  await expect(plan).toContainText("Chispazo");
  if(!await plan.evaluate(el=>el.hasAttribute("open"))) await plan.locator("summary").click();
  await expect(plan).toContainText("Si ambos van por Chesnaught");
  await expect(plan).toContainText("inmune a Chispazo");
  await expect(plan).toContainText("Porygon2 Z, queda expuesto");
  await page.getByRole("button",{name:"Individual",exact:true}).click();
  await expect(page.getByText("Primer turno · Protección",{exact:true})).toBeVisible();
});
