import { createContext, useContext, useId, useRef, useState, type ReactNode } from "react";
import { Bookmark, ChevronDown, ChevronUp } from "lucide-react";
import { useMobile } from "../../shared/useMobile";

export type SectionId = "pokemon" | "objetos" | "mts" | "entrenadores" | "inicial" | "conversiones" | "intercambios" | "notas";
export type SectionRequest = { zoneId: string; section: SectionId | null; sequence: number };
type Categoria = { id: SectionId; title: string; icon: ReactNode; count: number; progress?: string; pending?: number; color: string };
const Contexto = createContext<{ active: SectionId | null; prefix: string; close: () => void } | null>(null);

export const categoriaBusqueda = (kind?: string): SectionId | null => ({ salvaje: "pokemon", objeto: "objetos", mt: "mts", entrenador: "entrenadores", equipo: "entrenadores", inicial: "inicial", conversion: "conversiones", intercambio: "intercambios", nota: "notas" }[kind ?? ""] as SectionId | undefined) ?? null;

export function ZoneSections({ categories, initial = null, children }: { categories: Categoria[]; initial?: SectionId | null; children: ReactNode }) {
  const [active, setActive] = useState<SectionId | null>(initial);
  const prefix = useId();
  const nav = useRef<HTMLElement>(null);
  function close() {
    setActive(null);
    nav.current?.querySelector<HTMLButtonElement>(`[data-category="${active}"]`)?.focus({ preventScroll: true });
    nav.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }
  return <Contexto.Provider value={{ active, prefix, close }}>
    <nav ref={nav} aria-label="Contenido de esta zona" className="mb-4 grid scroll-mt-4 grid-cols-2 gap-2 md:hidden">
      {categories.filter((category) => category.count > 0).map((category) => <button key={category.id} type="button" id={`${prefix}-${category.id}-button`} data-category={category.id}
        aria-expanded={active === category.id} aria-controls={`${prefix}-${category.id}`} onClick={() => setActive(active === category.id ? null : category.id)}
        className={`flex min-h-16 min-w-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-sky-400 ${active === category.id ? "border-sky-500/60 bg-sky-500/10" : "border-slate-700/60 bg-slate-950/50"} ${category.id === "notas" ? "col-span-2" : ""}`}>
        <span className={`shrink-0 ${category.color}`}>{category.icon}</span>
        <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold text-slate-100">{category.title}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-400"><span>{category.progress ?? `${category.count} ${category.id === "notas" ? "notas" : "disponibles"}`}</span>
            {!!category.pending && <span className="inline-flex items-center gap-1 text-amber-300"><Bookmark className="size-3" />{category.pending} {category.pending === 1 ? "pendiente" : "pendientes"}</span>}</span>
        </span>
        <ChevronDown aria-hidden="true" className={`size-3.5 shrink-0 text-slate-400 ${active === category.id ? "rotate-180" : ""}`} />
      </button>)}
    </nav>
    {children}
  </Contexto.Provider>;
}

export function ZoneSection({ id, title, children }: { id: SectionId; title: string; children: ReactNode }) {
  const context = useContext(Contexto);
  if (!context) return children;
  return <section id={`${context.prefix}-${id}`} aria-label={title} className={context.active === id ? "block" : "hidden md:block"}>
    {children}
    <button type="button" aria-label={`Cerrar ${title} y volver a categorías`} className="mb-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 text-xs font-semibold text-sky-300 md:hidden" onClick={context.close}><ChevronUp className="size-4" />Volver a categorías</button>
  </section>;
}

export function CompactDetails({ children }: { children: ReactNode }) {
  const mobile = useMobile();
  return mobile ? <details className="relative z-10 mt-1 text-xs"><summary className="flex min-h-8 cursor-pointer list-none items-center gap-1 text-sky-300">Evolución y detalles <ChevronDown className="size-3" /></summary><div className="pt-1">{children}</div></details> : children;
}
