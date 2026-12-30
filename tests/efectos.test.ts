import {test} from "node:test";
import {equal,ok} from "node:assert/strict";
import {readFileSync} from "node:fs";
import {cobertura,estimar,evaluar,type Ataque,type Combatiente} from "../components/guia/estrategia";
import {rasgos} from "../components/shared/combate/efectos";
import type {Zone} from "../components/guia/types";

const base:Combatiente={nombre:"Prueba",nivel:40,stats:{HP:90,ATK:90,DEF:90,"SP.ATK":90,"SP.DEF":90,SPE:90},
 tipos:["normal"],habilidad:"",objeto:"",ataques:[],otros:[]};
const ataque:Ataque={tipo:"fire",nombre:"Puño Fuego",codigo:"FIREPUNCH",potencia:75,especial:false,precision:100};
function golpe(a:Partial<Combatiente>={},d:Partial<Combatiente>={},m:Partial<Ataque>={}) {
 return estimar({...base,...a},{...base,...d},{...ataque,...m},false,true);
}

test("el inventario de combates importantes distingue reglas de simples avisos y alternativas",()=>{
 const zonas:Zone[]=JSON.parse(readFileSync("data-src/pokemon_z_guia.json","utf8"));
 const rivales=zonas.flatMap(z=>z.entrenadores.filter(t=>t.tipo==="importante").flatMap(t=>t.equipo));
 for(const r of rivales){
  for(const h of r.habilidad.split("/")) ok(!cobertura(h).includes("Efecto no simulado"),h);
  ok(!cobertura(r.objeto,true).includes("Efecto no simulado"),r.objeto);
 }
 ok(cobertura("Periscopio",true).startsWith("Solo aviso"));
 ok(cobertura("Sin datos inventados").startsWith("Efecto no simulado"));
});

test("guante, contacto, puños y daño indirecto usan los rasgos del movimiento",()=>{
 ok(rasgos("FIREPUNCH").includes("j"));
 const casco={objeto:"Casco Dentado"};
 const fisico=golpe({},casco);
 ok(fisico.coste>16);
 equal(golpe({},casco,{codigo:"BULLDOZE"}).coste,0);
 equal(golpe({objeto:"Guante de Boxeo"},casco).coste,0);
 equal(golpe({habilidad:"Muro Mágico",objeto:"Vidasfera"},casco).coste,0);
 ok(golpe({habilidad:"Puño Férreo"}).max>fisico.max);
 equal(golpe({habilidad:"Puño Férreo"},{},{codigo:"BULLDOZE"}).max,fisico.max);
});

test("Potencia Bruta evita el desgaste de Vidasfera solo con efecto adicional",()=>{
 const a={habilidad:"Potencia Bruta",objeto:"Vidasfera"};
 equal(golpe(a).coste,0);
 equal(golpe(a,{},{codigo:"HYPERVOICE"}).coste,10);
 ok(golpe(a).max>golpe({objeto:a.objeto}).max);
});

test("Coraza y Chaleco Asalto reducen daño especial, no físico, en 2.19",()=>{
 const especial={especial:true};
 const coraza={objeto:"Coraza Asalto"};
 equal(golpe({},coraza).max,golpe().max);
 ok(golpe({},coraza,especial).max<golpe({},{},especial).max);
 ok(golpe({},{objeto:"Chaleco Asalto"},especial).max<golpe({},coraza,especial).max);
});

test("mineral y supermineral dependen del número de etapas restantes",()=>{
 const mineral={objeto:"Mineral Evolutivo"};
 equal(golpe({},mineral).max,golpe().max);
 ok(golpe({},{...mineral,evoluciones:1}).max<golpe().max);
 const supermin={objeto:"Super Mineral Evolutivo",evoluciones:1};
 equal(golpe({},supermin).max,golpe().max);
 ok(golpe({},{...supermin,evoluciones:2}).max<golpe().max);
});

test("Nerviosismo impide ambas clases de baya y una baya gastada no se reaplica",()=>{
 const d:Partial<Combatiente>={objeto:"Baya Caoca",tipos:["grass"]};
 const sin=golpe({},{...d,consumido:true});
 ok(golpe({},d).max<sin.max);
 equal(golpe({habilidad:"Nerviosismo"},d).max,sin.max);
 const cura={objeto:"Baya Zidra",ps:60};
 ok(golpe({},cura).psMin>golpe({habilidad:"Nerviosismo"},cura).psMin);
 equal(golpe({},{...cura,ps:1}).psMax,0);
 ok(golpe({},{objeto:"Restos"}).psMin>golpe().psMin);
});

test("las inmunidades curan sin hacer daño y Rompemoldes puede ignorarlas",()=>{
 const d={habilidad:"Absorbe Agua",ps:40};
 const agua={tipo:"water" as const};
 equal(golpe({},d,agua).psMin,65);
 ok(golpe({habilidad:"Rompemoldes"},d,agua).max>0);
});

test("Robustez y Banda Focus requieren todos los PS y no protegen dos veces",()=>{
 const fuerte={potencia:500};
 for(const d of [{habilidad:"Robustez"},{objeto:"Banda Focus"}]){
  equal(golpe({},d,fuerte).ko,false);
  equal(golpe({},{...d,ps:99},fuerte).ko,true);
 }
 equal(golpe({},{objeto:"Banda Focus",consumido:true},fuerte).ko,true);
 const shed:Partial<Combatiente>={nombre:"Shedinja",tipos:["ghost","bug"],habilidad:"Superguarda",objeto:"Banda Focus"};
 equal(golpe({},shed).max,0);
 equal(golpe({},{...shed,consumido:true}).ko,true);
 equal(golpe({},shed,{tipo:"water"}).efectividad,0);
});

test("umbral de Mar Llamas y multiplicadores de campo y clima",()=>{
 equal(golpe({habilidad:"Mar Llamas",ps:34}).max,golpe().max);
 ok(golpe({habilidad:"Mar Llamas",ps:33}).max>golpe().max);
 ok(golpe({clima:"lluvia"}).max<golpe({clima:"sol"}).max);
 const m={codigo:"BULLDOZE",tipo:"ground" as const};
 ok(golpe({terreno:"grass"},{},m).max<golpe({},{},m).max);
});

test("habilidades de conversión cambian el tipo antes de resolver inmunidades",()=>{
 equal(golpe({habilidad:"Voz de Valquiria"},{},{tipo:"normal",codigo:"HYPERVOICE"}).tipo,"ice");
 equal(golpe({habilidad:"Voz Fluida"},{habilidad:"Absorbe Agua"},{tipo:"normal"}).max,0);
 equal(golpe({habilidad:"Piel Feérica"},{tipos:["dragon"]},{tipo:"normal"}).efectividad,2);
});

test("velocidad, precisión y estados modifican los cruces",()=>{
 equal(evaluar({...base,habilidad:"Impulso"},base,false,false).velocidadRelativa,1);
 equal(evaluar({...base,estado:"paralizado"},base,false,true).velocidadRelativa,-1);
 equal(golpe({objeto:"Lupa"},{},{precision:80}).precision,88);
 equal(golpe({habilidad:"Entusiasmo"}).precision,80);
 ok(golpe({estado:"quemado"}).max<golpe().max);
 ok(golpe({habilidad:"Agallas",estado:"quemado"}).max>golpe().max);
});

test("Tenacidad y Competitivo combinan niveles sin perder la bajada inicial",()=>{
 const rival={habilidad:"Intimidación"};
 const especial={especial:true};
 ok(golpe({habilidad:"Tenacidad"},rival).max>golpe().max);
 ok(golpe({habilidad:"Competitivo"},rival,especial).max>golpe({},{},especial).max);
 equal(golpe({habilidad:"Competitivo"},{},especial).max,golpe({},{},especial).max);
 equal(golpe({habilidad:"Corte Fuerte"},rival).max,golpe().max);
});

test("Firmeza y Seguro Debilidad solo modifican golpes posteriores",()=>{
 const d={habilidad:"Firmeza",objeto:"Seguro Debilidad",tipos:["grass"] as Combatiente["tipos"]};
 const primero=golpe({},d);
 ok(primero.efectos.some(e=>e.includes("Seguro Debilidad")));
 ok(golpe({},{...d,impactos:1}).max<primero.max);
 ok(golpe({...d,seguro:true}).max>golpe(d).max);
 equal(golpe({...d,consumido:true}).max,golpe(d).max);
 ok(golpe({habilidad:"Autoestima",bajas:1}).max>golpe().max);
 ok(golpe({habilidad:"Relincho Negro",bajas:1},{},{especial:true}).max>golpe({},{},{especial:true}).max);
});

test("Liviano requiere perder un objeto y Nerviosismo bloquea la Baya Ziuela",()=>{
 const c={...base,habilidad:"Liviano",objeto:"Baya Ziuela"};
 equal(evaluar(c,base,false,true).velocidadRelativa,0);
 equal(evaluar({...c,consumido:true},base,false,true).velocidadRelativa,1);
 equal(evaluar({...c,estado:"paralizado"},base,false,true).velocidadRelativa,1);
 equal(evaluar({...c,estado:"paralizado"},{...base,habilidad:"Nerviosismo"},false,true).velocidadRelativa,-1);
});
