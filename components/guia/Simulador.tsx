import { useFichaCombate } from "../shared/useFichaCombate";
import { useState } from "react";
import { clave } from "../shared/normalizar";
import { Miniatura } from "./PlanVisual";
import { usePokemonZSprites } from "./usePokemonZSprites";
import { habilidadActiva, opcionesHabilidad } from "../shared/equipamiento";
import { useActiveTeam } from "../team-builder/hooks/useTeamStorage";
import type { Move } from "../team-builder/types";
import { ALL_TYPES, type PokeType } from "@/components/shared/combate/typeChart";
import { useMoveTypes } from "./useMoveTypes";
import { useSpeciesData } from "./useSpeciesData";
import { useAbilityDescriptions } from "@/components/shared/combate/useAbilityDescriptions";
import { useItemSprites } from "./useItemSprites";
import type { TrainerMon } from "./types";
import etapas from "./data/etapasZ.json";
import { canon } from "@/components/shared/combate/efectos";
import { estrategias, evaluar, nivelEquipo, cobertura, type Ataque, type Combatiente, type Cruce } from "./estrategia";

// Número de etapas restantes según PBS/pokemon de la versión 2.19.
function evoluciones(nombre:string) {
  const k=nombre.toLowerCase().replace(/ z$/, "");
  return Object.hasOwn(etapas,k) ? etapas[k as keyof typeof etapas] : 0;
}

type Condicion = Pick<Combatiente,"ps"|"estado"|"consumido"|"impactos"|"seguro"|"bajas">;
function Condiciones({mon, valor, actualizar}:{
  mon: Combatiente; valor: Condicion; actualizar:(v:Condicion)=>void;
}) {
  return <fieldset className="min-w-0 space-y-2">
    <legend className="font-semibold text-sky-200">{mon.nombre}</legend>
    <label className="block">PS de {mon.nombre} · {valor.ps ?? 100} %
      <input type="range" min="1" max="100" aria-label={"PS de "+mon.nombre}
        className="block h-9 w-full" value={valor.ps ?? 100} onChange={e=>actualizar({...valor,ps:+e.target.value})}/>
    </label>
    <select aria-label={"Estado de "+mon.nombre} className="min-h-11 w-full rounded-lg bg-slate-950 px-2"
      value={valor.estado ?? "normal"} onChange={e=>actualizar({...valor,estado:e.target.value as Condicion["estado"]})}>
      <option value="normal">Sin estado</option><option value="quemado">Quemadura</option>
      <option value="paralizado">Parálisis</option><option value="envenenado">Veneno normal</option>
    </select>
    {["firmeza","autoestima","relincho negro"].includes(canon(mon.habilidad)) &&
      <label className="block">{canon(mon.habilidad)==="firmeza"?"Golpes ya recibidos":"KO ya logrados"} desde la entrada
        <select className="block min-h-11 w-full rounded-lg bg-slate-950 px-2" value={valor.impactos ?? valor.bajas ?? 0}
          onChange={e=>actualizar({...valor,[canon(mon.habilidad)==="firmeza"?"impactos":"bajas"]:+e.target.value})}>
          {[0,1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}
        </select>
      </label>}
    {canon(mon.objeto)==="seguro debilidad" &&
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={!!valor.seguro}
        onChange={e=>actualizar({...valor,seguro:e.target.checked,consumido:false})}/>Seguro Debilidad ya activado</label>}
    {!valor.seguro && mon.objeto && !["ninguno","no especificado"].includes(canon(mon.objeto)) &&
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={!!valor.consumido}
        onChange={e=>actualizar({...valor,consumido:e.target.checked})}/>{mon.objeto} perdido o consumido desde la entrada</label>}
  </fieldset>;
}

function DetalleGolpe({golpe}: {golpe:Cruce["ataques"][number]}) {
  return <div className="border-t border-slate-700 py-2">
    <strong>{golpe.nombre}</strong> · {rango(golpe)} · precisión {golpe.precision} %
    <p className="text-sky-200">PS restantes del objetivo al final del turno · {golpe.psMin}–{golpe.psMax} %</p>
    {golpe.efectos.map((texto,i)=><p key={i} className="text-xs text-slate-300">{texto}</p>)}
  </div>;
}

function rango(a?: Cruce["ataques"][number]) {
  if (!a) return "Sin estimación";
  if (a.max===0 && a.efectividad>0) return "0 % · sobrevive con 1 PS";
  return !a.efectividad ? "Inmune" : a.min + "–" + a.max + " %" + (a.efectividad !== 1 ? " · ×" + a.efectividad : "");
}

function resumen(c: Cruce) {
  const ataque = c.ataques[0];
  return ataque?.efectividad ? ataque.nombre + " · " + rango(ataque) : "Sin ataque eficaz registrado";
}

function peligro(c: Cruce) {
  const peor = c.peligros[0];
  return peor ? peor.nombre + " · " + rango(peor) + (peor.ko ? " · Posible KO" : "") : "Daño rival desconocido";
}

export function Simulador({ rivales, inverso }: { rivales: TrainerMon[]; inverso: boolean }) {
  const {getSpriteUrl}=usePokemonZSprites();
  const [indice, cambiar] = useState(0);
  const [entrada, iniciar] = useState(true);
  const [puesto, elegir] = useState(0);
  const [condiciones, ajustar] = useState<Record<string,Condicion>>({});
  const [terreno, campo] = useState<Combatiente["terreno"]>();
  const [clima, tiempo] = useState<Combatiente["clima"]>();
  const [elecciones, escoger] = useState<Record<number,string>>({});
  const ficha = useFichaCombate();
  const [team] = useActiveTeam("pokemon-z");
  const { getSpeciesInfo, loaded } = useSpeciesData();
  const { findMove, loaded: movimientosListos } = useMoveTypes();
  const { getAbilityDescription } = useAbilityDescriptions();
  const { getItemDescription } = useItemSprites();
  const nivel = nivelEquipo(rivales);
  const actual = rivales[indice] ?? rivales[0];
  if (!actual || !nivel) return <p>No hay niveles disponibles para este combate.</p>;
  if (!loaded || !movimientosListos) return <p>Consultando datos de combate…</p>;

  function clasificar(lista: (string | Move)[]) {
    const ataques: Ataque[] = [];
    const otros: string[] = [];
    for (const mov of lista) {
      const nombre = typeof mov==="string" ? mov : mov.nameEs || mov.name;
      if (!nombre.trim()) continue;
      const m = findMove(nombre);
      const propio = typeof mov==="string" ? null : mov;
      const tipo = (propio?.hiddenPowerType || m?.typeApi || propio?.type) as PokeType;
      const potencia = m?.basePower ?? propio?.power ?? 0;
      if (!ALL_TYPES.includes(tipo) || potencia<=1 || (m?.categoryEn ?? propio?.category)==="Status") {
        otros.push(nombre);
        continue;
      }
      ataques.push({ nombre, tipo, codigo:m?.internalName, infalible:m?.accuracy===0, potencia, especial: (m?.categoryEn ?? propio?.category)==="Special",
        precision: m?.accuracy || propio?.accuracy || 100 });
    }
    return { ataques, otros };
  }

  function enemigo(r: TrainerMon): Combatiente | null {
    const info = getSpeciesInfo(r.especie,r);
    if (!info?.stats || !Number(r.nivel)) return null;
    const id=rivales.indexOf(r);
    return {...condiciones["r"+id], clima, terreno, evoluciones:evoluciones(r.spriteBase || r.especie), nombre:r.especie, nivel:Number(r.nivel), stats:info.stats, tipos:info.types,
      habilidad:elecciones[id] || r.habilidad || info.habilidad || "", objeto:r.objeto || "", ...clasificar(r.movimientos)};
  }
  const rival = enemigo(actual);
  const faltan = { "Sin datos base": [] as string[], "Elige habilidad": [] as string[], "Falta un ataque con daño estimable": [] as string[] };
  const aliados = team.map(ficha).flatMap((s,i) => {
    if (!s.name) return [];
    const tipos = s.types.filter((t): t is PokeType=>ALL_TYPES.includes(t as PokeType));
    const stats = s.stats ?? getSpeciesInfo(s.name.replace(/ Z$/, ""))?.stats;
    if (!stats || !tipos.length) { faltan["Sin datos base"].push(s.name); return []; }
    const habilidad = habilidadActiva(s);
    if (!habilidad && opcionesHabilidad(s).length>1) faltan["Elige habilidad"].push(s.name);
    const datos = clasificar(s.moves);
    if (!datos.ataques.length) faltan["Falta un ataque con daño estimable"].push(s.name);
    return [{...condiciones["a"+i+s.name], clima, terreno, evoluciones:evoluciones(s.name),nombre:s.name, tipos, stats, nivel, habilidad:habilidad ?? "", objeto:s.heldItem ?? "", ...datos, i}];
  });
  const activo = aliados.find(a=>a.i===puesto) ?? aliados[0];
  const comparar = (r: Combatiente, sale: boolean) => aliados.map(a=>evaluar(a,r,inverso,sale));
  const cruces = rival ? comparar(rival,entrada) : [];
  const frente = cruces.find(c=>c.aliado===activo);
  const siguientes = rivales.filter(r=>r!==actual).map(r=>{
    const mon = enemigo(r);
    const grupo = mon ? comparar(mon,true) : [];
    return {r, grupo, mejor:estrategias(grupo,[])[1].orden.find(c=>c.ataques[0]?.efectividad)};
  });
  const planes = estrategias(cruces.filter(c=>c.ataques[0]?.efectividad), siguientes.map(s=>s.grupo));
  const probable = frente?.peligros.find(m=>m.efectividad);
  const cambios = cruces.filter(c=>c!==frente).map(c=>({
    c, golpe:c.peligros.find(m=>m.nombre===probable?.nombre)
  })).sort((a,b)=>(a.golpe?.max ?? 100)-(b.golpe?.max ?? 100) || (a.c.peligros[0]?.max ?? 100)-(b.c.peligros[0]?.max ?? 100));
  const cambio = cambios[0];
  const proteger = entrada && clave(rival?.habilidad ?? "")==="acometida"
    ? aliados.find(a=>(a.consumido || !["chaleco asalto","coraza asalto"].includes(canon(a.objeto))) && a.otros.some(n=>["proteccion","deteccion"].includes(clave(n)))) : null;
  const aviso = (a: Combatiente) => [cobertura(a.habilidad),a.consumido?"":cobertura(a.objeto,true)]
    .filter(texto=>texto.startsWith("Solo aviso")).map(texto=>texto.replace("Solo aviso · ",""));
  const select = "mt-1 block min-h-11 w-full rounded-lg border border-slate-600 bg-slate-950 px-2 text-sm text-white";
  const caja = "rounded-xl border border-slate-700 bg-slate-900/80 p-3";
  return <div className="space-y-3 text-sm leading-relaxed text-slate-200">
    <div className={caja}>
      <h3 className="font-bold text-sky-200">Equipo de Pokémon Z · Nv. {nivel}</h3>
      <p className="text-xs text-slate-300">Tu equipo usa el nivel del rival más alto.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label>Rival en campo<select className={select} value={indice} onChange={e=>{cambiar(Number(e.target.value)); iniciar(true);}}>
          {rivales.map((r,i)=><option key={i} value={i}>{r.especie} · Nv. {r.nivel}</option>)}
        </select></label>
        {activo && <label>Tu Pokémon en campo<select className={select} value={activo.i} onChange={e=>elegir(Number(e.target.value))}>
          {aliados.map(a=><option key={a.i} value={a.i}>{a.nombre} · {a.i+1}</option>)}
        </select></label>}
      </div>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={entrada} onChange={e=>iniciar(e.target.checked)}/>Primer turno tras entrar</label>
      {rival && activo && <details className="mb-3 rounded-lg border border-slate-700 p-2">
        <summary className="cursor-pointer py-2 text-sky-200">Condiciones del combate</summary>
        <p className="mb-3 text-xs">Los ajustes se guardan por Pokémon durante la simulación.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Condiciones mon={activo} valor={condiciones["a"+activo.i+activo.nombre] ?? {}}
            actualizar={v=>ajustar(prev=>({...prev,["a"+activo.i+activo.nombre]:v}))}/>
          <Condiciones mon={rival} valor={condiciones["r"+indice] ?? {}}
            actualizar={v=>ajustar(prev=>({...prev,["r"+indice]:v}))}/>
        </div>
        <label>Clima<select className={select} value={clima ?? ""} onChange={e=>tiempo((e.target.value || undefined) as Combatiente["clima"])}>
          <option value="">Automático por habilidad</option><option value="normal">Sin clima</option>
          <option value="sol">Sol</option><option value="lluvia">Lluvia</option>
          <option value="arena">Tormenta de arena</option><option value="granizo">Granizo</option>
        </select></label>
        <label>Terreno<select className={select} value={terreno ?? ""} onChange={e=>campo((e.target.value || undefined) as Combatiente["terreno"])}>
          <option value="">Automático por habilidad</option><option value="normal">Sin terreno</option>
          <option value="grass">Hierba</option><option value="electric">Eléctrico</option>
          <option value="psychic">Psíquico</option><option value="misty">Niebla</option>
        </select></label>
        <button type="button" className="min-h-11 text-sky-300" onClick={()=>{ajustar({}); campo(undefined); tiempo(undefined); iniciar(true); escoger({});}}>Restablecer condiciones</button>
      </details>}
      {actual.habilidad?.includes("/") && <label>Habilidad rival posible
        <select className={select} value={elecciones[indice] ?? ""} onChange={e=>escoger({...elecciones,[indice]:e.target.value})}>
          <option value="">Sin confirmar · sin bonificación</option>
          {actual.habilidad.split("/").map(h=><option key={h} value={h.trim()}>{h.trim()}</option>)}
        </select></label>}
      {rival && <div className="text-xs text-slate-300">
        {rival.habilidad && <p><strong className="text-amber-200">{rival.habilidad}</strong> · {getAbilityDescription(rival.habilidad) ?? "Efecto sin confirmar"}</p>}
        {rival.objeto && rival.objeto!=="Ninguno" && <p><strong>{rival.objeto}{(rival.consumido || rival.seguro) && " (inactivo)"}</strong> · {canon(rival.objeto)==="coraza asalto" ? "En v2.19 aumenta la Defensa Especial un 40 %, aunque la ficha indica Defensa." : getItemDescription(rival.objeto) ?? "Efecto sin confirmar"}</p>}
        {!!rival.otros.length && <p className="text-amber-200">También puede usar {rival.otros.join(", ")}. No se estima su efecto.</p>}
      </div>}
    </div>
    {!rival && <p>Faltan estadísticas del rival para estimar este cruce.</p>}
    {!aliados.length && <p>Añade Pokémon y movimientos en Mi equipo y banquillo para obtener estrategias.</p>}
    {Object.entries(faltan).map(([titulo,nombres])=>nombres.length>0 &&
      <p key={titulo} className="rounded-lg border border-amber-700/40 bg-amber-950/30 p-2 text-xs text-amber-100">
        <strong className="block text-amber-300">{titulo}</strong>{nombres.join(", ")}
      </p>)}
    {frente && rival && <>
      <section className={caja}>
        <h3 className="font-bold">{activo.nombre} frente a {rival.nombre}</h3>
        <p className="text-sky-200">{frente.velocidadRelativa>0 ? "Tienes ventaja de Velocidad" : frente.velocidadRelativa<0 ? "El rival es más rápido" : "Empate de Velocidad"} · sin prioridad</p>
        <p className="text-xs text-slate-300">PS iniciales · {activo.nombre} {activo.ps ?? 100} % · {rival.nombre} {rival.ps ?? 100} %</p>
        <p>Tu ataque recomendado · {resumen(frente)}</p>
        <details className="my-2 rounded-lg bg-slate-950/50 px-2"><summary className="cursor-pointer py-3 text-sky-300">Comparar ataques y ver efectos</summary>
          {[{mon:activo,lista:frente.ataques},{mon:rival,lista:frente.peligros}].map(({mon,lista},i)=>
            <div key={i} className="mb-3">
              <p className="font-semibold text-emerald-200">Ataca {mon.nombre}</p>
              {lista.map((g,j)=><DetalleGolpe key={j} golpe={g}/>)}
            </div>)}
        </details>
        {[...aviso(activo),...aviso(rival)].map((texto,i)=><p key={i} className="text-xs text-amber-200">Sin incluir en el cálculo · {texto}</p>)}
        {frente.ataques[0]?.efectos.map((e,i)=> <p key={i} className="text-xs text-amber-200">{e}</p>)}
        {proteger && <p className="my-2 rounded-lg bg-emerald-950 p-2 text-emerald-200">Para agotar Acometida, abre con {proteger.nombre} y usa {proteger.otros.find(n=>["proteccion","deteccion"].includes(clave(n)))}. Después desmarca el primer turno para comparar.</p>}
        <p className="mt-2 font-semibold">Daño que podrías recibir</p>
        {!frente.peligros.length && <p>Sin ataques rivales de daño estimable.</p>}
        {frente.peligros.map((a,i)=><p key={i} className="flex flex-wrap justify-between gap-x-2">
          {a.nombre}<span className={a.max>=75?"text-rose-300":a.max>=40?"text-amber-200":"text-emerald-300"}>{rango(a)}</span>
        </p>)}
        {probable && cambios.length>0 && <div className="mt-3 border-t border-slate-700 pt-2">
          <p>Si esperas <strong>{probable.nombre}</strong>, {cambios[0].golpe && cambios[0].golpe.max<probable.max
            ? "considera cambiar a " + cambios[0].c.aliado.nombre + " · " + rango(cambios[0].golpe)
            : "ningún cambio reduce el daño máximo de ese ataque"}.</p>
          {cambio.golpe && cambio.golpe.max<probable.max &&
            <p className="text-amber-200">Si el rival elige otro ataque, cuidado con {peligro(cambio.c)}.</p>}
          <details><summary className="cursor-pointer py-2 text-sky-300">Comparar cambios y riesgos</summary>
            {cambios.map(({c,golpe},i)=><div key={i} className="border-t border-slate-700 py-2">
              <strong>{c.aliado.nombre}</strong> · {rango(golpe)}
              <p className="text-amber-200">Mayor amenaza · {peligro(c)}</p>
              <p>Respuesta · {resumen(c)}</p>
            </div>)}
          </details>
        </div>}
      </section>
      {planes[0].orden.length > 0 && <section>
        <h3 className="mb-2 font-semibold">Tres planes de apertura</h3>
        <div className="grid gap-2 grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]">
          {planes.map(({estilo,orden},i)=>{
            const c = orden[0];
            const reserva = siguientes.find(s=>s.mejor && s.mejor.aliado!==c.aliado);
            const despues = i===0 && entrada && clave(rival.habilidad)==="acometida"
              ? evaluar(c.aliado,rival,inverso,false) : null;
            return <div className={`${caja} border-t-2 ${["border-t-emerald-400","border-t-sky-400","border-t-orange-400"][i]}`} key={estilo}>
              <h4 className="flex items-center gap-2 font-bold"><Miniatura nombre={c.aliado.nombre} url={getSpriteUrl(c.aliado.nombre)}/>{estilo}</h4>
              <p className="mt-2 font-semibold">Abre con {c.aliado.nombre}</p>
              <p>{resumen(c)}</p>
              <p className="text-xs">Precisión estimada {c.ataques[0].precision} % · {c.velocidadRelativa>0?"más rápido":c.velocidadRelativa<0?"más lento":"empate"}</p>
              <p className="mt-2 text-amber-200">Riesgo · {peligro(c)}</p>
              {c.peligros[0]?.ko && <p className="text-rose-300">No cuentes con aguantar un golpe.</p>}
              {c.ataques[0].min<(rival.ps ?? 100) && c.peligros[0]?.max>=50 && <p className="text-xs">Revisa tus PS antes de repetir el ataque.</p>}
              {despues && <p className="mt-2 text-xs">Al acabar Acometida, el mayor riesgo pasa a ser {peligro(despues)}.</p>}
              {i===1 && reserva?.mejor && <p className="mt-2 text-xs">Guarda a {reserva.mejor.aliado.nombre} para {reserva.r.especie} con {reserva.mejor.ataques[0].nombre}.</p>}
              {i===2 && <p className="mt-2 text-xs">{!c.ataques[0].ko
                ? "Prepara un segundo ataque. El primero no alcanzaría el KO."
                : c.ataques[0].min<(rival.ps ?? 100) ? "El KO depende del daño. Prevé una respuesta rival."
                : "Posible KO de un golpe si aciertas y atacas a tiempo."}</p>}
              {orden[1] && <p className="mt-2 text-xs">Alternativa · {orden[1].aliado.nombre} con {orden[1].ataques[0].nombre}</p>}
            </div>;
          })}
        </div>
        <p className="mt-1 text-xs text-slate-400">Los planes pueden coincidir. Si cambias durante el turno, debes resistir el golpe antes de atacar.</p>
      </section>}
      {!!siguientes.length && <section className={caja}>
        <h3 className="font-bold">A quién reservar</h3>
        {siguientes.map(({r,mejor},i)=><p key={i}>{r.especie} · Nv. {r.nivel} → {mejor ? mejor.aliado.nombre+" con "+resumen(mejor) : "Sin respuesta estimable"}</p>)}
      </section>}
      <details className={caja}><summary className="cursor-pointer text-sky-200">Habilidades y objetos considerados</summary>
        {[rival,...aliados].map((a,i)=><div key={i} className="mt-2 border-t border-slate-700 py-2">
          <strong>{a.nombre}</strong>
          <p>{a.habilidad || "Sin habilidad elegida"} · {cobertura(a.habilidad)}</p>
          <p>{a.objeto || "Sin objeto"} · {a.consumido ? "Inactivo" : cobertura(a.objeto,true)}</p>
          {["chaleco asalto","coraza asalto"].includes(canon(a.objeto)) && !a.consumido && <p>No permite elegir movimientos de estado.</p>}
          {canon(a.objeto).endsWith("eleccion") && !a.consumido && <p>Elige un ataque y mantenlo hasta cambiar de Pokémon.</p>}
        </div>)}
      </details>
    </>}
    {activo && <p className="text-xs text-slate-300">Daño estimado por golpe con estadísticas medias. No incluye críticos, prioridad ni curas.</p>}
  </div>;
}
