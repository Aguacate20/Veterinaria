import type { Metadata } from "next";
import Link from "next/link";
import AccessGate from "@/components/premium/AccessGate";
import PremiumForm from "@/components/premium/PremiumForm";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Evaluación completa",
  description: "Anamnesis completa con fotos e informe detallado para llevar al veterinario.",
  robots: { index: false, follow: false },
};

const FEATURES = [
  ["Anamnesis como en consulta", "Reseña, antecedentes, síntomas por sistema con preguntas de profundización, hábitos y signos en casa."],
  ["Hasta 4 fotos etiquetadas", "Cuerpo, zona afectada, encías, ojos, heces o vómito. Cada una se analiza por separado."],
  ["Informe detallado", "Posibilidades a considerar ordenadas por probabilidad, exámenes que suelen pedirse, plan por días y señales de alarma."],
  ["Nota para el veterinario", "Un resumen profesional listo para imprimir o enviar por WhatsApp a tu clínica."],
];

export default function PremiumPage() {
  return (
    <main className="mx-auto max-w-4xl px-5 pb-24 pt-8 sm:px-8">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/" className="text-sm font-semibold text-brand-700 hover:underline">← Huella Sana</Link>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">Beta</span>
      </div>

      <header className="mt-8 print:hidden">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-600">Evaluación completa</p>
        <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-brand-900 sm:text-5xl">Llega a la consulta con todo listo</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink/70">
          Una historia clínica guiada, paso a paso, como la que te haría el veterinario, y un informe completo con lo que conviene revisar, qué hacer mientras tanto y una nota lista para llevar a la clínica.
        </p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {FEATURES.map(([t, d]) => (
            <li key={t} className="rounded-xl border border-sand-200 bg-white/70 p-4">
              <p className="text-sm font-semibold text-brand-900">{t}</p>
              <p className="mt-1 text-sm text-ink/65">{d}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-ink/55">Toma entre 5 y 8 minutos. Si tu mascota tiene dificultad para respirar, convulsiones, sangrado abundante o colapsa, no sigas: acude a urgencias ahora.</p>
      </header>

      <div className="mt-10">
        <AccessGate>
          <PremiumForm />
        </AccessGate>
      </div>

      <div className="print:hidden"><SiteFooter /></div>
    </main>
  );
}
