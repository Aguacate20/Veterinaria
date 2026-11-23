"use client";

/** Piezas pequeñas reutilizadas en el formulario premium. */

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="field-label">
        {label} {hint && <span className="font-normal text-ink/45">({hint})</span>}
      </label>
      {children}
    </div>
  );
}

export function Segment<T extends string>({
  value,
  onChange,
  options,
  cols,
}: {
  value: T | undefined;
  onChange: (v: T) => void;
  options: readonly { value: T; label: string }[];
  cols?: number;
}) {
  const n = cols ?? Math.min(options.length, 4);
  return (
    <div className="segment" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.value} type="button" data-active={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chips({ selected, onToggle, options }: { selected: string[]; onToggle: (id: string) => void; options: readonly { id: string; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.id} type="button" className="chip" data-active={selected.includes(o.id)} aria-pressed={selected.includes(o.id)} onClick={() => onToggle(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="mb-8 flex flex-wrap items-center gap-x-2 gap-y-2 text-xs font-semibold">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span
            className={`grid h-6 w-6 place-items-center rounded-full ${
              i < current ? "bg-brand-500 text-white" : i === current ? "bg-brand-100 text-brand-800 ring-2 ring-brand-400" : "bg-sand-100 text-ink/40"
            }`}
          >
            {i < current ? "✓" : i + 1}
          </span>
          <span className={i === current ? "text-brand-900" : "text-ink/45"}>{s}</span>
          {i < steps.length - 1 && <span className="mx-1 h-px w-4 bg-sand-200" />}
        </li>
      ))}
    </ol>
  );
}
