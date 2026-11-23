"use client";

import { PHOTO_LABELS, type PhotoLabel } from "@/lib/premium/schema";
import type { PremiumResponse } from "./PremiumForm";

const LEVEL = {
  emergencia: { label: "Emergencia", sub: "Acude al veterinario hoy, lo antes posible", bar: "bg-red-500", bg: "bg-red-50", ring: "border-red-200", badge: "bg-red-600 text-white", accent: "text-red-800" },
  pronto: { label: "Consulta pronto", sub: "Programa una cita en las próximas 24–72 horas", bar: "bg-amber-400", bg: "bg-amber-50", ring: "border-amber-200", badge: "bg-amber-500 text-white", accent: "text-amber-900" },
  observar: { label: "Observa en casa", sub: "Vigila su evolución y consulta si no mejora", bar: "bg-brand-500", bg: "bg-brand-50", ring: "border-brand-200", badge: "bg-brand-600 text-white", accent: "text-brand-900" },
} as const;

const LIKELIHOOD = { alta: "bg-brand-600 text-white", media: "bg-brand-200 text-brand-900", baja: "bg-sand-100 text-ink/60" } as const;

type Props = {
  data: PremiumResponse;
  petName?: string;
  species: "perro" | "gato";
  photos: { label: PhotoLabel; dataUrl: string }[];
  onReset: () => void;
};

export default function PremiumReport({ data, petName, species, photos, onReset }: Props) {
  const r = data.result;
  const L = LEVEL[r.urgency];
  const who = petName ?? (species === "perro" ? "tu perro" : "tu gato");
  const date = new Date().toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="rise space-y-6 print:space-y-4">
      {/* Barra de acciones (no se imprime) */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-ink/60">Informe generado el {date}</p>
        <div className="flex gap-2">
          <button type="button" className="btn-primary !py-2.5 text-sm" onClick={() => window.print()}>Descargar PDF / Imprimir</button>
          <button type="button" className="btn-ghost" onClick={onReset}>Nueva evaluación</button>
        </div>
      </div>

      {/* Encabezado impreso */}
      <div className="hidden print:block">
        <p className="text-xs text-ink/50">Huella Sana · Informe de orientación avanzada · {date}</p>
      </div>

      <section className={`card overflow-hidden border ${L.ring}`}>
        <div className={`h-1.5 ${L.bar}`} />
        <div className={`p-6 sm:p-8 ${L.bg}`}>
          <div className="flex flex-wrap items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${L.badge}`}>{L.label}</span>
            <span className="text-xs text-ink/55">Confianza: <strong>{r.confidence}</strong></span>
          </div>
          <h2 className={`font-display mt-3 text-2xl font-semibold sm:text-3xl ${L.accent}`}>{L.sub}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink/80">{r.urgencyReason}</p>
          {data.redFlags.length > 0 && (
            <div className="mt-4 rounded-xl border border-red-200 bg-white/80 p-4">
              <p className="text-sm font-bold text-red-700">Señales que activaron la alerta (reglas de seguridad)</p>
              <ul className="mt-1 list-disc pl-5 text-sm text-ink/80">{data.redFlags.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          )}
        </div>
      </section>

      <Section title="Resumen clínico" icon="🩺">
        <p className="leading-relaxed text-ink/80">{r.clinicalSummary}</p>
      </Section>

      {r.problemList.length > 0 && (
        <Section title="Lista de problemas por sistema" icon="📋">
          <dl className="grid gap-3 sm:grid-cols-2">
            {r.problemList.map((p) => (
              <div key={p.system} className="rounded-xl border border-sand-200 bg-sand-50/60 p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-brand-700">{p.system}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-ink/80">{p.findings}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      <Section title="Posibilidades a considerar (no son diagnósticos)" icon="🔍">
        <ol className="space-y-4">
          {r.differentials.map((d, i) => (
            <li key={d.name} className="rounded-xl border border-sand-200 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-lg font-semibold text-brand-900">{i + 1}. {d.name}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${LIKELIHOOD[d.likelihood]}`}>probabilidad {d.likelihood}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink/80"><strong className="text-ink">Por qué encaja:</strong> {d.why}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink/80"><strong className="text-ink">Qué revisará el veterinario:</strong> {d.whatVetChecks}</p>
            </li>
          ))}
        </ol>
      </Section>

      <div className="grid gap-6 md:grid-cols-2 print:block print:space-y-4">
        {r.likelyTests.length > 0 && (
          <Section title="Exámenes que probablemente pedirán" icon="🧪">
            <ul className="space-y-2 text-sm">
              {r.likelyTests.map((t) => (
                <li key={t.test} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" /><span><strong className="text-ink">{t.test}:</strong> {t.purpose}</span></li>
              ))}
            </ul>
          </Section>
        )}
        {r.photoFindings.length > 0 && (
          <Section title="Qué se observa en las fotos" icon="📷">
            <ul className="space-y-3 text-sm">
              {r.photoFindings.map((p, i) => (
                <li key={i} className="flex gap-3">
                  {photos[i] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photos[i].dataUrl} alt={PHOTO_LABELS[photos[i].label]} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                  )}
                  <span><strong className="text-ink">{p.photo}:</strong> {p.findings}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>

      <Section title={`Plan en casa para ${who}`} icon="🏠">
        <div className="grid gap-4 sm:grid-cols-3 print:block print:space-y-3">
          <PlanCol title="Hoy" items={r.homePlan.today} />
          <PlanCol title="Próximas 24 h" items={r.homePlan.next24h} />
          <PlanCol title="Próximos 3 días" items={r.homePlan.next72h} />
        </div>
      </Section>

      <div className="grid gap-6 md:grid-cols-2 print:block print:space-y-4">
        <Section title="Acude de inmediato si…" icon="🚨" tone="danger"><List items={r.warningSigns} /></Section>
        <Section title="Evita" icon="⛔"><List items={r.avoid} /></Section>
      </div>

      <Section title="Preguntas y datos para la consulta" icon="💬"><List items={r.questionsForVet} /></Section>

      <Section title="Nota para el veterinario" icon="📝" tone="note">
        <p className="whitespace-pre-line text-sm leading-relaxed text-ink/85">{r.vetNote}</p>
        <p className="mt-3 text-xs text-ink/50">Resumen preparado por el propietario con apoyo de Huella Sana a partir de la información que él mismo reportó. No constituye valoración clínica.</p>
      </Section>

      <Section title="Limitaciones de este informe" icon="ℹ️">
        <p className="text-sm leading-relaxed text-ink/70">{r.limitations}</p>
      </Section>

      <div className="card p-5 text-xs text-ink/55 print:border-0 print:p-0">
        Este informe es una orientación avanzada generada con inteligencia artificial a partir de lo que reportó el propietario. No es un diagnóstico ni reemplaza el examen físico y el criterio de un médico veterinario. Modelo: {data.model}.
      </div>
    </div>
  );
}

function Section({ title, icon, children, tone }: { title: string; icon: string; children: React.ReactNode; tone?: "danger" | "note" }) {
  const cls = tone === "danger" ? "border-red-200 bg-red-50/40" : tone === "note" ? "border-brand-200 bg-brand-50/40" : "";
  return (
    <section className={`card p-6 ${cls} print:break-inside-avoid print:p-4`}>
      <h3 className="flex items-center gap-2 text-sm font-bold text-brand-900"><span aria-hidden>{icon}</span> {title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function PlanCol({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-sand-200 bg-sand-50/60 p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-brand-700">{title}</p>
      <div className="mt-2"><List items={items} /></div>
    </div>
  );
}

function List({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-ink/50">—</p>;
  return (
    <ul className="space-y-2 text-sm leading-relaxed text-ink/80">
      {items.map((it) => (
        <li key={it} className="flex gap-2.5"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" /><span>{it}</span></li>
      ))}
    </ul>
  );
}
