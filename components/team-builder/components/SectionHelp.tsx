import { Lightbulb } from "lucide-react";
import type { Lang } from "../types";

export function SectionHelp({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-sky-700/50 bg-sky-950/40 px-3 text-sm leading-relaxed text-sky-200">
      <details className="xl:hidden">
        <summary className="cursor-pointer py-2.5 font-medium">
          {lang === "es" ? "Cómo usar esta sección" : "How to use this section"}
        </summary>
        <div className="pb-3">{children}</div>
      </details>
      <div className="hidden items-start gap-3 py-3 xl:flex">
        <Lightbulb className="size-5 shrink-0" aria-hidden="true" />
        <div>{children}</div>
      </div>
    </div>
  );
}
