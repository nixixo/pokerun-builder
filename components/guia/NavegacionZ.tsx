import Link from "next/link";
import { almacenLocal } from "../shared/almacenLocal";
import { POKEDEX_KEY } from "../team-builder/utils/constants";

export function NavegacionZ({abrir,abierto}:{abrir?:()=>void;abierto?:boolean}){
  const estilo="flex min-h-11 items-center justify-center rounded-lg px-2 text-center text-sm font-semibold";
  return <nav aria-label="Partida de Pokémon Z" className="my-2 grid grid-cols-2 gap-2 text-sky-100">
    {abrir ? <>
      <Link className={estilo+" bg-slate-800"} href="/guia">Guía y capturas</Link>
      <button className={estilo+" bg-sky-900"} aria-expanded={abierto} onClick={abrir}>Planificar equipo {abierto?"−":"+"}</button>
    </> : <>
      <span className={estilo+" bg-sky-900"} aria-current="page">Guía y capturas</span>
      <Link className={estilo+" bg-slate-800"} href="/?equipo=z#planificar" onClick={()=>almacenLocal.escribir(POKEDEX_KEY,"pokemon-z")}>Planificar equipo →</Link>
    </>}
  </nav>;
}
