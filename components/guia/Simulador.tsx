import { useGuideGame } from "@/games/context";
import { battleSlot, battleMember } from "@/components/shared/combate/gameEffects";
import { Desplegable } from "./Interfaz";
import { IconoTarjetaObjeto } from "./zona/iconoTarjetaObjeto";
import { Package, CloudSun, Sprout, ArrowRightLeft, ChartNoAxesCombined, Swords, Shield, SlidersHorizontal, Zap } from "lucide-react";
import { EstadoVacio } from "../shared/EstadoVacio";
import { Checkbox } from "../shared/booleanControls";
import { MarcadorCombate, BarraDanio } from "./MarcadorCombate";
import { HoverDescription } from "./hoverDescription";
import { useFichaCombate } from "../shared/useFichaCombate";
import { useState } from "react";
import { clave } from "../shared/normalizar";
import { Miniatura } from "./PlanVisual";
import { useGuideSprites } from "./useGuideSprites";
import { habilidadActiva, opcionesHabilidad } from "../shared/equipamiento";
import { useActiveTeam } from "../team-builder/hooks/useTeamStorage";
import type { Move } from "../team-builder/types";
import { ALL_TYPES, type PokeType } from "@/components/shared/combate/typeChart";
import { useMoveTypes } from "./useMoveTypes";
import { useSpeciesData } from "./useSpeciesData";
import { useAbilityDescriptions } from "@/components/shared/combate/useAbilityDescriptions";
import { useItemSprites } from "./useItemSprites";
import type { TrainerMon } from "./types";
import { aperturaIndividual, apoyos, protege } from "./aperturas";
import { SimuladorDoble } from "./SimuladorDoble";
import { EquipoRecomendado } from "./EquipoRecomendado";
import type { Partida } from "./usePartidaGuia";
import { TypeBadge } from "./TipoCombate";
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
  return <fieldset className="min-w-0 space-y-1 rounded-xl border border-slate-700 bg-slate-900 p-1.5 text-xs [overflow-wrap:anywhere]">
    <legend className="max-w-full px-1 font-semibold text-sky-200">{mon.nombre}</legend>
    <label className="block text-emerald-300">PS · {valor.ps ?? 100} %
      <input type="range" min="1" max="100" aria-label={"PS de "+mon.nombre}
        className="block h-8 min-w-0 w-full accent-emerald-400" value={valor.ps ?? 100} onChange={e=>actualizar({...valor,ps:+e.target.value})}/>
    </label>
    <select aria-label={"Estado de "+mon.nombre} className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 text-slate-100"
      value={valor.estado ?? "normal"} onChange={e=>actualizar({...valor,estado:e.target.value as Condicion["estado"]})}>
      <option value="normal">Sin estado</option><option value="quemado">Quemadura</option>
      <option value="paralizado">Parálisis</option><option value="envenenado">Veneno normal</option>
    </select>
    {["firmeza","autoestima","relincho negro"].includes(canon(mon.habilidad)) &&
      <label className="block">{canon(mon.habilidad)==="firmeza"?"Golpes":"KO"}
        <select className="block min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 text-slate-100" value={valor.impactos ?? valor.bajas ?? 0}
          onChange={e=>actualizar({...valor,[canon(mon.habilidad)==="firmeza"?"impactos":"bajas"]:+e.target.value})}>
          {[0,1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}
        </select>
      </label>}
    {canon(mon.objeto)==="seguro debilidad" &&
      <Checkbox checked={!!valor.seguro} onChange={seguro=>actualizar({...valor,seguro,consumido:false})}>Seguro activado</Checkbox>}
    {!valor.seguro && mon.objeto && !["ninguno","no especificado"].includes(canon(mon.objeto)) &&
      <Checkbox checked={!!valor.consumido} onChange={consumido=>actualizar({...valor,consumido})}>Objeto gastado</Checkbox>}
  </fieldset>;
}

function AvisoEfecto({estado}:{estado:string}) {
  const [visible,mostrar]=useState(false);
  if (estado==="Inactivo") return <span className="ml-auto text-slate-400">Inactivo</span>;
  if (estado!=="Efecto no simulado" && !estado.startsWith("Solo aviso") && estado!=="Alternativas sin confirmar") return null;
  const texto=estado.replace("Solo aviso · ","Efecto no simulado · ");
  return <button type="button" aria-label={texto} title={texto} aria-expanded={visible}
    onClick={()=>mostrar(!visible)} onBlur={()=>mostrar(false)}
    className="relative ml-auto grid size-9 shrink-0 place-items-center rounded-full text-amber-300">
    <span className="grid size-5 place-items-center rounded-full border border-amber-400/60 bg-amber-400/10 font-black">!</span>
    {visible && <span role="tooltip" className="absolute right-0 bottom-full z-10 w-40 rounded-lg border border-amber-500/40 bg-slate-950 p-2 text-left shadow-lg">{texto}</span>}
  </button>;
}

function GrupoAtaques({nombre, lista, recibido=false}: {
  nombre: string; lista: Cruce["ataques"]; recibido?: boolean;
}) {
  const titulo = recibido ? "Daño que podrías recibir" : "Daño que puedes hacer";
  const Icono = recibido ? Shield : Swords;
  return <div role="group" aria-label={titulo} className={`min-w-0 rounded-xl border p-2 ${recibido
    ? "border-rose-400/30 bg-rose-950/30 text-rose-200"
    : "border-emerald-400/30 bg-emerald-950/30 text-emerald-200"}`}>
    <div className="mb-2 flex flex-wrap items-center gap-x-1.5 text-xs font-bold">
      <Icono className="size-4"/>{recibido ? "Recibes" : "Infliges"}
      <span className="ml-auto break-words font-medium">{nombre}</span>
    </div>
    {!lista.length && <EstadoVacio titulo={recibido ? "Sin ataques rivales de daño estimable" : "Sin ataque eficaz registrado"}/>}
    <div className="grid grid-cols-2 gap-1.5">
      {lista.map((a,i)=>{
        const recomendado = !recibido && i===0 && a.efectividad>0;
        return <p key={i} className={`flex min-w-0 flex-col rounded-lg border p-2 text-xs ${lista.length===1?"col-span-2":""} ${recomendado
          ? "border-emerald-400/70 bg-emerald-900/50"
          : recibido ? "border-rose-400/20 bg-rose-950/40" : "border-emerald-400/20 bg-slate-950/50"}`}>
          <strong className="[overflow-wrap:anywhere] text-slate-50">{a.nombre}</strong>
          <span className="my-1 flex flex-wrap items-center gap-1">
            <TypeBadge type={a.tipo}/>
            {recomendado && <span className="text-[11px] font-semibold text-emerald-200">★ Recomendado</span>}
          </span>
          <span className="mt-auto font-bold tabular-nums">{rango(a)}</span>
          <BarraDanio min={a.min} max={a.max} recibido={recibido}/>
        </p>;
      })}
    </div>
  </div>;
}

function DetalleGolpe({golpe}: {golpe:Cruce["ataques"][number]}) {
  return <div className="mt-1 rounded-lg bg-slate-900/80 p-2 text-xs text-slate-300">
    <div className="flex flex-wrap items-center gap-1"><TypeBadge type={golpe.tipo}/><strong className="text-slate-100">{golpe.nombre}</strong><span className="ml-auto tabular-nums">{rango(golpe)}</span></div>
    <BarraDanio min={golpe.min} max={golpe.max}/>
    <p className="text-slate-400">Precisión {golpe.precision} % · PS al final del turno · {golpe.psMin}–{golpe.psMax} %</p>
    {[...new Set(golpe.efectos)].map((texto,i)=><p key={i} className="text-xs text-slate-300">{texto}</p>)}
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

export function Simulador({ partida, rivales, inverso, dobleInicial, apoyo, nombreApoyo }: { dobleInicial:boolean; apoyo:TrainerMon[]; nombreApoyo?:string; partida:Partida; rivales: TrainerMon[]; inverso: boolean }) {
  const {getSpriteUrl}=useGuideSprites();
  const [doble,modo]=useState(dobleInicial && rivales.length>=2);
  const [vista, ver] = useState("Cruce");
  const [indice, cambiar] = useState(0);
  const [entrada, iniciar] = useState(true);
  const [puesto, elegir] = useState(0);
  const [condiciones, ajustar] = useState<Record<string,Condicion>>({});
  const [terreno, campo] = useState<Combatiente["terreno"]>();
  const [clima, tiempo] = useState<Combatiente["clima"]>();
  const [elecciones, escoger] = useState<Record<number,string>>({});
  const ficha = useFichaCombate();
  const { id: gameId, label, guide: {effects, profile} } = useGuideGame();
  const [team] = useActiveTeam(gameId);
  const { getSpeciesInfo, loaded } = useSpeciesData();
  const { findMove, loaded: movimientosListos } = useMoveTypes();
  const { getAbilityDescription } = useAbilityDescriptions();
  const { getItemDescription, getItemSpriteUrl } = useItemSprites();
  const nivel = nivelEquipo(rivales);
  const actual = rivales[indice] ?? rivales[0];
  if (!actual || !nivel) return <EstadoVacio titulo="Combate sin niveles registrados"/>;
  if (!loaded || !movimientosListos) return <div className="rounded-xl bg-slate-900 p-4 text-center" role="status">Consultando datos de combate…</div>;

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
      ataques.push({ nombre, tipo, codigo:m?.internalName, rasgos:profile === "z" ? undefined : m?.flags ?? "", infalible:m?.accuracy===0, potencia, especial: (m?.categoryEn ?? propio?.category)==="Special",
        precision: m?.accuracy || propio?.accuracy || 100 });
    }
    return { ataques, otros };
  }

  function enemigo(r: TrainerMon): Combatiente | null {
    const info = getSpeciesInfo(r.especie,r);
    if (!info?.stats || !Number(r.nivel)) return null;
    const id=rivales.indexOf(r);
    return battleMember({...condiciones["r"+id], clima, terreno, evoluciones:evoluciones(r.spriteBase || r.especie), nombre:r.especie, ivNormal:r.ivNormal, naturaleza:r.naturaleza, nivel:Number(r.nivel), stats:info.stats, tipos:info.types,
      habilidad:elecciones[id] || r.habilidad || info.habilidad || "", objeto:r.objeto || "", ...clasificar(r.movimientos)}, effects);
  }
  const rival = enemigo(actual);
  const faltan = { "Sin datos base": [] as string[], "Elige habilidad": [] as string[], "Falta un ataque con daño estimable": [] as string[] };
  const aliados = team.map(s => battleSlot(ficha(s), effects)).flatMap((s,i) => {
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
  const otro = cambio?.c.peligros.find(m=>m.nombre!==probable?.nombre && m.efectividad);
  const tactica=frente && rival ? aperturaIndividual(frente,rival,entrada) : undefined;
  const proteger = entrada && clave(rival?.habilidad ?? "")==="acometida" && !tactica
    ? aliados.find(a=>apoyos(a).some(o=>protege(o.clave))) : null;
  const aviso = (a: Combatiente) => [cobertura(a.habilidad),a.consumido?"":cobertura(a.objeto,true)]
    .filter(texto=>texto.startsWith("Solo aviso")).map(texto=>texto.replace("Solo aviso · ",""));
  const select = "mt-1 block min-h-11 w-full rounded-lg border border-slate-600 bg-slate-950 px-2 text-sm text-white";
  const mostrarPlanes = planes[0].orden.length > 0;
  const vistas = ["Cruce", ...(mostrarPlanes ? ["Planes"] : []), ...(siguientes.length ? ["Reservas"] : [])];
  const abierta = vistas.includes(vista) ? vista : "Cruce";
  const caja = "rounded-xl border border-slate-700 bg-slate-900/80 p-3";
  return <div className="space-y-3 text-sm leading-relaxed text-slate-200">
    {rivales.length>=2 && <div role="group" aria-label="Formato de combate" className="flex gap-1 rounded-xl border border-slate-700 bg-slate-950 p-1">
      {["Individual","Doble"].map((texto,i)=><button key={texto} onClick={()=>modo(!!i)} aria-pressed={doble===!!i}
        className="min-h-11 flex-1 rounded-lg font-bold aria-pressed:bg-sky-700">{texto}</button>)}
    </div>}
    <EquipoRecomendado partida={partida} rivales={rivales.map(enemigo).filter(r=>r!==null)}
      inverso={inverso} nivel={nivel} entrada={entrada} clasificar={clasificar} evoluciones={evoluciones}
      condiciones={condiciones} clima={clima} terreno={terreno}/>
    {doble ? <>
      <Checkbox checked={entrada} onChange={iniciar}>Primer turno tras entrar</Checkbox>
      <SimuladorDoble aliados={aliados} rivales={rivales.map(enemigo).filter(m=>m!==null)}
        nombre={nombreApoyo} apoyo={apoyo.map(enemigo).filter(m=>m!==null)} inverso={inverso} entrada={entrada}/>
    </> : <>
    <div className="space-y-2 rounded-2xl border border-sky-900 bg-slate-900/90 p-2">
      <div className="flex items-center gap-2 px-1 py-1 text-xs font-bold text-sky-200">
        <Swords className="size-4"/>Equipo de {label} · Nv. {nivel}
      </div>
      <MarcadorCombate
        activo={{seleccion:activo?.i ?? -1, cambiar:elegir,
          opciones:aliados.map(a=>({...a,valor:a.i,sprite:team[a.i].sprite || getSpriteUrl(a.nombre)}))}}
        rival={{seleccion:indice,cambiar:i=>{cambiar(i);iniciar(true);},
          opciones:rivales.map((r,i)=>({valor:i,nombre:r.especie,nivel:r.nivel,ps:condiciones["r"+i]?.ps,
            tipos:getSpeciesInfo(r.especie,r)?.types ?? [],sprite:getSpriteUrl(r.especie,r.spriteBase)}))}}/>
      {actual.habilidad?.includes("/") && <label className="block rounded-xl bg-amber-950/25 p-2 text-xs font-semibold text-amber-200">Habilidad rival posible
        <select className={select} value={elecciones[indice] ?? ""} onChange={e=>escoger({...elecciones,[indice]:e.target.value})}>
          <option value="">Sin confirmar · sin bonificación</option>
          {actual.habilidad.split("/").map(h=><option key={h} value={h.trim()}>{h.trim()}</option>)}
        </select></label>}
      {rival && (rival.otros.length>0 || (rival.habilidad && rival.habilidad!=="No especificada") || (rival.objeto && !["Ninguno","No especificado"].includes(rival.objeto))) && <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-950/15 p-2 text-xs text-slate-300">
        {rival.habilidad && rival.habilidad!=="No especificada" && <HoverDescription label={rival.habilidad} description={getAbilityDescription(rival.habilidad)}>
          <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-950/40 px-2 py-1.5 font-semibold text-amber-200"><Zap aria-hidden="true" className="size-4 shrink-0"/>{rival.habilidad}</span>
        </HoverDescription>}
        {rival.objeto && !["Ninguno","No especificado"].includes(rival.objeto) && <HoverDescription objeto sprite={getItemSpriteUrl(rival.objeto)} label={rival.objeto}
          description={profile === "z" && canon(rival.objeto)==="coraza asalto" ? "En v2.19 aumenta la Defensa Especial un 40 %, aunque la ficha indica Defensa." : getItemDescription(rival.objeto)}>
          <span className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-950/40 px-2 py-1.5 font-semibold text-sky-200"><IconoTarjetaObjeto sprite={getItemSpriteUrl(rival.objeto)} fallback={<Package className="size-4"/>}/>{rival.objeto}{(rival.consumido || rival.seguro) && " (inactivo)"}</span>
        </HoverDescription>}
        {!!rival.otros.length && <p className="w-full rounded-lg bg-slate-950/40 px-2 py-1 text-slate-400">Sin estimar · {rival.otros.join(", ")}</p>}
      </div>}
      {rival && activo && <div className="rounded-xl border border-slate-700 bg-slate-950/50 px-2">
      <Checkbox className="w-full py-2 text-xs" checked={entrada} onChange={iniciar}>Primer turno tras entrar</Checkbox>
      <details className="border-t border-slate-700 open:pb-2">
        <Desplegable><SlidersHorizontal className="mr-1 inline size-4"/>Condiciones del combate</Desplegable>
        <div className="grid grid-cols-2 gap-1.5">
          <Condiciones mon={activo} valor={condiciones["a"+activo.i+activo.nombre] ?? {}}
            actualizar={v=>ajustar(prev=>({...prev,["a"+activo.i+activo.nombre]:v}))}/>
          <Condiciones mon={rival} valor={condiciones["r"+indice] ?? {}}
            actualizar={v=>ajustar(prev=>({...prev,["r"+indice]:v}))}/>
        <label className="min-w-0 text-xs text-sky-200"><CloudSun className="mr-1 inline size-4"/>Clima<select className={select} value={clima ?? ""} onChange={e=>tiempo((e.target.value || undefined) as Combatiente["clima"])}>
          <option value="">Auto</option><option value="normal">Sin clima</option>
          <option value="sol">Sol</option><option value="lluvia">Lluvia</option>
          <option value="arena">Tormenta de arena</option><option value="granizo">Granizo</option>
        </select></label>
        <label className="min-w-0 text-xs text-sky-200"><Sprout className="mr-1 inline size-4"/>Terreno<select className={select} value={terreno ?? ""} onChange={e=>campo((e.target.value || undefined) as Combatiente["terreno"])}>
          <option value="">Auto</option><option value="normal">Sin terreno</option>
          <option value="grass">Hierba</option><option value="electric">Eléctrico</option>
          <option value="psychic">Psíquico</option><option value="misty">Niebla</option>
        </select></label>
        </div>
        <button type="button" className="mt-2 min-h-11 w-full rounded-xl bg-sky-950 text-xs text-sky-200" onClick={()=>{ajustar({}); campo(undefined); tiempo(undefined); iniciar(true); escoger({});}}>Restablecer condiciones</button>
      </details></div>}

    </div>
    {!rival && <EstadoVacio titulo="Faltan estadísticas del rival"/>}
    {!aliados.length && <EstadoVacio titulo="Equipo vacío" detalle="Añade un Pokémon con movimientos en Mi equipo para simular el combate."/>}
    {Object.entries(faltan).map(([titulo,nombres])=>nombres.length>0 &&
      <p key={titulo} className="rounded-lg border border-amber-700/40 bg-amber-950/30 p-2 text-xs text-amber-100">
        <strong className="block text-amber-300">{titulo}</strong>{nombres.join(", ")}
      </p>)}
    {frente && rival && <>
      <div role="group" aria-label="Análisis del combate" className="flex gap-1 rounded-xl border border-slate-700 bg-slate-950 p-1">
        {vistas.map(nombre=><button key={nombre} aria-pressed={abierta===nombre} onClick={()=>ver(nombre)}
          className="min-h-11 min-w-0 flex-1 rounded-lg text-xs font-bold text-slate-300 aria-pressed:bg-sky-700 aria-pressed:text-white">{nombre}</button>)}
      </div>
      <section hidden={abierta!=="Cruce"} className={caja+" @container"}>
        <h3 className="flex items-center gap-2 font-bold"><Swords className="size-4 text-sky-300"/>Primer cruce</h3>
        <p className="mt-2 rounded-lg bg-sky-950 p-2 text-xs text-sky-200"><Zap className="mr-1 inline size-4"/>{frente.velocidadRelativa>0 ? "Tienes ventaja de Velocidad" : frente.velocidadRelativa<0 ? "El rival es más rápido" : "Empate de Velocidad"} · sin prioridad</p>
        <div className="my-2 grid gap-2 @[42rem]:grid-cols-2">
          <GrupoAtaques nombre={activo.nombre} lista={frente.ataques}/>
          <GrupoAtaques nombre={rival.nombre} lista={frente.peligros} recibido/>
        </div>
        <details className="my-2 rounded-xl bg-slate-950/50 px-2"><Desplegable>Comparar ataques y ver efectos</Desplegable>
          {[{mon:activo,lista:frente.ataques},{mon:rival,lista:frente.peligros}].map(({mon,lista},i)=>
            <div key={i} className="mb-3">
              <p className={i ? "font-semibold text-rose-200" : "font-semibold text-emerald-200"}>Ataca {mon.nombre}</p>
              {lista.map((g,j)=><DetalleGolpe key={j} golpe={g}/>)}
            </div>)}
          {[...new Set([...aviso(activo),...aviso(rival)])].map(texto=><p key={texto} className="pb-2 text-xs text-slate-400">Sin simular · {texto}</p>)}
        </details>
        {tactica && <div className="my-2 rounded-xl border border-sky-700 bg-sky-950/50 p-3 text-xs text-sky-100">
          <strong className="mb-1 flex items-center gap-1 text-sm"><Shield className="size-4"/>Primer turno · {tactica.nombre}</strong>
          {tactica.motivo}
        </div>}
        {proteger && <p className="my-2 rounded-lg bg-emerald-950 p-2 text-emerald-200">Para agotar Acometida, abre con {proteger.nombre} y usa {apoyos(proteger).find(o=>protege(o.clave))?.nombre}. Después desmarca el primer turno para comparar.</p>}
        {probable && cambios.length>0 && <div className="mt-3 rounded-xl border border-sky-900 bg-sky-950/40 p-2">
          <div className="flex flex-wrap items-center gap-2 text-xs"><Shield className="size-4 text-sky-300"/>Si esperas
            <TypeBadge type={probable.tipo}/><strong className="text-sm text-white">{probable.nombre}</strong>
          </div>
          {cambio.golpe && cambio.golpe.max<probable.max ? <>
            <div className="my-2 flex items-center gap-2 rounded-xl bg-emerald-950/60 p-2">
              <Miniatura nombre={cambio.c.aliado.nombre} url={getSpriteUrl(cambio.c.aliado.nombre)}/>
              <div className="min-w-0 break-words"><strong><ArrowRightLeft className="mr-1 inline size-4 text-emerald-300"/>{cambio.c.aliado.nombre}</strong>
                <div className="text-xs text-emerald-200">{rango(cambio.golpe)}</div>
              </div>
            </div>
            {otro && <div className="flex flex-wrap items-center gap-1 rounded-lg bg-amber-950/40 p-2 text-xs text-amber-200">
                Riesgo <TypeBadge type={otro.tipo}/>{otro.nombre} · {rango(otro)}
              </div>}
          </> : <p className="mt-2 rounded-lg bg-slate-900 p-2 text-xs">Ningún cambio reduce el daño máximo.</p>}
          <details className="mt-2 rounded-xl bg-slate-950/50 px-2"><Desplegable>Comparar cambios y riesgos</Desplegable>
            <div className="grid gap-2 pb-2 grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))]">
            {cambios.map(({c,golpe},i)=><div key={i} className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Miniatura nombre={c.aliado.nombre} url={getSpriteUrl(c.aliado.nombre)}/>
                <strong className="text-sm">{c.aliado.nombre}</strong><span className="ml-auto tabular-nums">{rango(golpe)}</span>
              </div>
              {golpe && <BarraDanio min={golpe.min} max={golpe.max}/>}
              <p className="mt-2 flex flex-wrap items-center gap-1 text-amber-200"><Shield className="size-3.5"/>Mayor amenaza · {peligro(c)}</p>
              <p className="mt-1 flex flex-wrap items-center gap-1 text-emerald-200"><Swords className="size-3.5"/>Respuesta · {resumen(c)}</p>
            </div>)}
            </div>
          </details>
        </div>}
      </section>
      {mostrarPlanes && <section hidden={abierta!=="Planes"} className={caja}>
        <h3 className="mb-2 font-semibold">Tres planes de apertura</h3>
        <div className="grid gap-2 grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]">
          {planes.map(({estilo,orden},i)=>{
            const c = orden[0];
            const apoyo = i===0 ? aperturaIndividual(c,rival,entrada) : undefined;
            const reserva = siguientes.find(s=>s.mejor && s.mejor.aliado!==c.aliado);
            const despues = i===0 && entrada && clave(rival.habilidad)==="acometida"
              ? evaluar(c.aliado,rival,inverso,false) : null;
            return <div className={`${caja} border-t-2 ${["border-t-emerald-400","border-t-sky-400","border-t-orange-400"][i]}`} key={estilo}>
              <h4 className="flex items-center gap-2 font-bold"><Miniatura nombre={c.aliado.nombre} url={getSpriteUrl(c.aliado.nombre)}/>{estilo}</h4>
              <p className="mt-2 font-semibold">Abre con {c.aliado.nombre}</p>
              {apoyo && <div className="mt-2 rounded-lg bg-sky-950 p-2 text-xs text-sky-100"><strong className="block">{apoyo.nombre}</strong>{apoyo.motivo}</div>}
              <p className="mt-2 text-emerald-200">{apoyo && apoyo.nombre!==c.ataques[0].nombre && "Si atacas · "}{resumen(c)}</p>
              <BarraDanio min={c.ataques[0].min} max={c.ataques[0].max}/>
              <p className="text-xs">Precisión estimada {c.ataques[0].precision} % · {c.velocidadRelativa>0?"más rápido":c.velocidadRelativa<0?"más lento":"empate"}</p>
              <p className="mt-2 text-amber-200">Riesgo · {peligro(c)}</p>
              {c.peligros[0] && <BarraDanio min={c.peligros[0].min} max={c.peligros[0].max} recibido/>}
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
        <p className="mt-2 rounded-lg bg-slate-950/70 p-2 text-xs text-slate-300">Los planes pueden coincidir. Si cambias durante el turno, debes resistir el golpe antes de atacar.</p>
      </section>}
      {!!siguientes.length && <section hidden={abierta!=="Reservas"} className={caja}>
        <h3 className="font-bold">A quién reservar</h3>
        <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-2">
          {siguientes.map(({r,mejor},i)=><div key={i} className="rounded-xl border border-slate-700 bg-slate-950/60 p-2">
            <div className="flex items-center gap-2">
              <Miniatura nombre={r.especie} url={getSpriteUrl(r.especie,r.spriteBase)}/>
              <strong>{r.especie} · Nv. {r.nivel}</strong>
            </div>
            {mejor ? <div className="mt-2 flex items-center gap-2 border-t border-slate-800 pt-2">
              <Miniatura nombre={mejor.aliado.nombre} url={getSpriteUrl(mejor.aliado.nombre)}/>
              <div><strong className="text-emerald-300">{mejor.aliado.nombre}</strong><p className="text-xs">{resumen(mejor)}</p></div>
            </div> : <p className="mt-1 rounded-lg bg-amber-950/40 p-2 text-amber-200">Sin respuesta estimable</p>}
          </div>)}
        </div>
      </section>}
      <details className={caja}><Desplegable>Habilidades y objetos considerados</Desplegable>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {[rival,...aliados].map((a,i)=><div key={i} className="min-w-0 space-y-1 rounded-xl border border-slate-700 bg-slate-950/70 p-2 text-xs [overflow-wrap:anywhere]">
          <div className="flex items-center gap-2"><Miniatura nombre={a.nombre} url={getSpriteUrl(a.nombre)}/>
            <strong className="text-sm">{a.nombre}</strong><span className={i?"text-sky-300":"text-rose-300"}>{i?"Equipo":"Rival"}</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-amber-950/30 p-2">
            <Zap className="mx-1 size-4 shrink-0 text-amber-300"/>
            <strong className="text-amber-200">{a.habilidad || "Sin habilidad elegida"}</strong>{a.habilidad && <AvisoEfecto estado={cobertura(a.habilidad)}/>}
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-sky-950/40 p-2">
            <IconoTarjetaObjeto sprite={getItemSpriteUrl(a.objeto)} fallback={<Package className="size-4 text-sky-300"/>}/>
            <strong className="text-sky-200">{a.objeto || "Sin objeto"}</strong>{a.objeto && <AvisoEfecto estado={a.consumido || a.seguro ? "Inactivo" : cobertura(a.objeto,true)}/>}
          </div>
          {["chaleco asalto","coraza asalto"].includes(canon(a.objeto)) && !a.consumido && <p>No permite elegir movimientos de estado.</p>}
          {canon(a.objeto).endsWith("eleccion") && !a.consumido && <p>Elige un ataque y mantenlo hasta cambiar de Pokémon.</p>}
        </div>)}
        </div>
      </details>
    </>}
    {activo && <p className="rounded-xl border border-slate-700 bg-slate-950/70 p-3 text-xs text-slate-300"><ChartNoAxesCombined className="mr-1 inline size-4"/>Daño estimado por golpe. {actual.ivNormal != null ? "Rival en modo normal, con IV y EV del juego. Naturaleza variable estimada como neutra." : "Estadísticas medias."} No incluye críticos, prioridad ni curas.</p>}
    </>}
  </div>;
}
