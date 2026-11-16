import { Check } from "lucide-react";
import type { MouseEventHandler, ReactNode } from "react";

type ControlProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children?: ReactNode;
  className?: string;
};

type CheckboxProps = ControlProps & {
  label?: string;
  title?: string;
  onClick?: MouseEventHandler<HTMLLabelElement>;
  tone?: "control" | "progress";
};

export function Checkbox({ checked, onChange, children, className = "", label, title, onClick, tone = "control" }: CheckboxProps) {
  const active = tone === "progress"
    ? "peer-checked:border-emerald-400/60 peer-checked:bg-emerald-400/15 peer-checked:text-emerald-300"
    : "peer-checked:border-sky-400/60 peer-checked:bg-sky-400/15 peer-checked:text-sky-200";

  return (
    <label title={title} onClick={onClick} className={`group inline-flex min-h-8 cursor-pointer select-none items-center gap-2 ${className}`}>
      <input type="checkbox" aria-label={label} checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className={`inline-flex size-4.5 shrink-0 items-center justify-center rounded-sm border border-slate-500 bg-slate-950 text-transparent group-hover:border-sky-300 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-300 ${active}`}>
        <Check size={12} strokeWidth={2.5} />
      </span>
      {children}
    </label>
  );
}

export function Switch({ checked, onChange, children, className = "" }: ControlProps) {
  return (
    <label className={`group inline-flex min-h-9 cursor-pointer select-none items-center gap-2 ${className}`}>
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className="relative h-5 w-9 shrink-0 rounded-full border border-slate-500 bg-slate-800 after:absolute after:left-0.5 after:top-0.5 after:size-3.5 after:rounded-full after:bg-slate-300 motion-safe:after:transition-transform group-hover:border-sky-300 peer-checked:border-sky-400 peer-checked:bg-sky-400/25 peer-checked:after:translate-x-4 peer-checked:after:bg-sky-200 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-300" />
      {children}
    </label>
  );
}

export function FilterCheckbox({ checked, onChange, children }: Omit<ControlProps, "className">) {
  return (
    <Checkbox checked={checked} onChange={onChange}
      className="rounded-full border border-slate-700 bg-slate-900/70 px-3 text-xs font-semibold text-slate-300 hover:border-slate-500 has-checked:border-sky-400/50 has-checked:bg-sky-400/10 has-checked:text-sky-200">
      {children}
    </Checkbox>
  );
}
