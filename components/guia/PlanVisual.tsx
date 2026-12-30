import { ZoneSpriteImg } from "./zoneSpriteImage";

export function Miniatura({ nombre, url }: { nombre: string; url?: string | null }) {
  return <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-slate-950/70 ring-1 ring-inset ring-white/10">
    {nombre ? <ZoneSpriteImg rawUrl={url} alt="" className="size-11 object-contain [image-rendering:pixelated]" placeholderClassName="size-6 opacity-50" />
      : <span className="text-xl text-sky-300">+</span>}
  </span>;
}
