"use client";

import { useMemo, useRef, useState } from "react";
import { FOLLOW_UPS, PHOTO_LABELS, SYSTEMS, type PhotoLabel, type PremiumInput, type PremiumResult } from "@/lib/premium/schema";
import { compressImage } from "@/lib/compressImage";
import AppearancePicker from "@/components/AppearancePicker";
import type { Appearance } from "@/lib/appearance";
import { Chips, Field, Segment, Stepper } from "./ui";
import PremiumReport from "./PremiumReport";

type Photo = { label: PhotoLabel; dataUrl: string };

type Form = {
  pet: Omit<PremiumInput["pet"], "ageYears" | "ageMonths" | "weightKg"> & { ageYears: string; ageMonths: string; weightKg: string };
  history: PremiumInput["history"];
  problem: PremiumInput["problem"];
  habits: PremiumInput["habits"];
  vitals: Omit<PremiumInput["vitals"], "temperature" | "respRate" | "heartRate" | "bodyCondition" | "appearance"> & {
    temperature: string;
    respRate: string;
    heartRate: string;
    bodyCondition: string;
    appearance: Appearance;
  };
  photos: Photo[];
};

const INITIAL: Form = {
  pet: { species: "perro", name: "", breed: "", ageYears: "", ageMonths: "", sex: "no_se", neutered: "no_se", weightKg: "", food: "", environment: "interior", otherPets: "no" },
  history: { vaccinated: "no_se", lastVaccine: "", dewormInternal: "no_se", dewormExternal: "no_se", surgeries: "", previousDiseases: "", currentMeds: "", allergies: "" },
  problem: { mainComplaint: "", onset: "1_2_dias", course: "igual", severity: "leve", symptoms: [], followUps: {}, trigger: "", treatmentsTried: "" },
  habits: { appetite: "normal", water: "normal", urine: "normal", stool: "normal", activity: "normal", behavior: "normal" },
  vitals: { temperature: "", respRate: "", heartRate: "", gums: "no_se", crt: "no_se", hydration: "no_se", bodyCondition: "", appearance: {} },
  photos: [],
};

const STEPS = ["Mascota", "Antecedentes", "Problema", "Hábitos", "En casa", "Fotos"];

export type PremiumResponse = { result: PremiumResult; redFlags: string[]; model: string; anamnesis: string };

export default function PremiumForm() {
  const [form, setForm] = useState<Form>(INITIAL);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<PremiumResponse | null>(null);
  const [photoLabel, setPhotoLabel] = useState<PhotoLabel>("zona_afectada");
  const fileInput = useRef<HTMLInputElement>(null);

  const setSection = <K extends keyof Form>(k: K, patch: Partial<Form[K]>) => setForm((f) => ({ ...f, [k]: { ...f[k], ...patch } }));

  const toggleSymptom = (id: string) =>
    setForm((f) => {
      const has = f.problem.symptoms.includes(id);
      const symptoms = has ? f.problem.symptoms.filter((s) => s !== id) : [...f.problem.symptoms, id];
      const followUps = { ...(f.problem.followUps ?? {}) };
      if (has) for (const q of FOLLOW_UPS[id] ?? []) delete followUps[q.id];
      return { ...f, problem: { ...f.problem, symptoms, followUps } };
    });

  const activeFollowUps = useMemo(
    () => form.problem.symptoms.flatMap((id) => (FOLLOW_UPS[id] ?? []).map((q) => ({ symptom: id, ...q }))),
    [form.problem.symptoms],
  );

  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("El archivo debe ser una imagen.");
    if (form.photos.length >= 4) return setError("Máximo 4 fotos.");
    try {
      setError(null);
      const dataUrl = await compressImage(file, 170_000);
      setForm((f) => ({ ...f, photos: [...f.photos, { label: photoLabel, dataUrl }] }));
    } catch {
      setError("No pudimos leer la imagen. Prueba con otra.");
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const validStep = (i: number): string | null => {
    if (i === 0 && form.pet.ageYears === "") return "Indica la edad.";
    if (i === 2 && form.problem.mainComplaint.trim().length < 5) return "Describe el motivo de consulta.";
    return null;
  };

  const next = () => {
    const err = validStep(step);
    if (err) return setError(err);
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async () => {
    for (let i = 0; i < STEPS.length; i++) {
      const err = validStep(i);
      if (err) {
        setStep(i);
        return setError(err);
      }
    }
    setStatus("loading");
    setError(null);
    const payload: PremiumInput = {
      pet: {
        ...form.pet,
        ageYears: Number(form.pet.ageYears),
        ageMonths: form.pet.ageMonths ? Number(form.pet.ageMonths) : undefined,
        weightKg: form.pet.weightKg ? Number(form.pet.weightKg) : null,
      },
      history: form.history,
      problem: form.problem,
      habits: form.habits,
      vitals: {
        ...form.vitals,
        temperature: form.vitals.temperature ? Number(form.vitals.temperature) : null,
        respRate: form.vitals.respRate ? Number(form.vitals.respRate) : null,
        heartRate: form.vitals.heartRate ? Number(form.vitals.heartRate) : null,
        bodyCondition: form.vitals.bodyCondition ? Number(form.vitals.bodyCondition) : null,
        appearance: form.vitals.appearance as PremiumInput["vitals"]["appearance"],
      },
      photos: form.photos,
    };
    try {
      const r = await fetch("/api/premium/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = await r.json();
      if (!r.ok) {
        if (d.emergency) setError(`${d.error} Importante: marcaste señales de emergencia (${(d.redFlags as string[]).join("; ")}). Acude al veterinario ahora.`);
        else setError(d.error ?? "Error desconocido");
        setStatus("idle");
        return;
      }
      setResponse(d);
      setStatus("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("No se pudo conectar con el servidor.");
      setStatus("idle");
    }
  };

  if (status === "done" && response) {
    return (
      <PremiumReport
        data={response}
        petName={form.pet.name || undefined}
        species={form.pet.species}
        photos={form.photos}
        onReset={() => {
          setForm(INITIAL);
          setResponse(null);
          setStatus("idle");
          setStep(0);
        }}
      />
    );
  }

  const sp = form.pet.species;
  const who = form.pet.name || (sp === "perro" ? "tu perro" : "tu gato");

  return (
    <div className="card p-6 sm:p-10">
      <Stepper steps={STEPS} current={step} />

      {step === 0 && (
        <div className="space-y-6">
          <h2 className="font-display text-2xl font-semibold text-brand-900">Reseña de la mascota</h2>
          <Field label="¿Es un perro o un gato?">
            <Segment value={sp} onChange={(v) => setSection("pet", { species: v })} options={[{ value: "perro", label: "🐶 Perro" }, { value: "gato", label: "🐱 Gato" }]} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre" hint="opcional" htmlFor="name"><input id="name" className="input" value={form.pet.name ?? ""} onChange={(e) => setSection("pet", { name: e.target.value })} maxLength={40} /></Field>
            <Field label="Raza" hint="o 'mestizo'" htmlFor="breed"><input id="breed" className="input" placeholder={sp === "perro" ? "Ej. Labrador, criollo…" : "Ej. Persa, común europeo…"} value={form.pet.breed ?? ""} onChange={(e) => setSection("pet", { breed: e.target.value })} maxLength={60} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Edad: años" htmlFor="ay"><input id="ay" className="input" type="number" inputMode="numeric" min={0} max={30} value={form.pet.ageYears} onChange={(e) => setSection("pet", { ageYears: e.target.value })} placeholder="0 si es cachorro" /></Field>
            <Field label="y meses" htmlFor="am"><input id="am" className="input" type="number" inputMode="numeric" min={0} max={11} value={form.pet.ageMonths} onChange={(e) => setSection("pet", { ageMonths: e.target.value })} placeholder="0–11" /></Field>
            <Field label="Peso (kg)" hint="aprox." htmlFor="w"><input id="w" className="input" type="number" inputMode="decimal" step={0.1} min={0} value={form.pet.weightKg} onChange={(e) => setSection("pet", { weightKg: e.target.value })} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sexo"><Segment value={form.pet.sex} onChange={(v) => setSection("pet", { sex: v })} options={[{ value: "macho", label: "Macho" }, { value: "hembra", label: "Hembra" }, { value: "no_se", label: "No sé" }]} /></Field>
            <Field label="¿Esterilizado?"><Segment value={form.pet.neutered} onChange={(v) => setSection("pet", { neutered: v })} options={[{ value: "si", label: "Sí" }, { value: "no", label: "No" }, { value: "no_se", label: "No sé" }]} /></Field>
          </div>
          <Field label="Alimento que come" hint="marca o tipo" htmlFor="food"><input id="food" className="input" placeholder="Ej. concentrado adulto, casera, mixta…" value={form.pet.food ?? ""} onChange={(e) => setSection("pet", { food: e.target.value })} maxLength={120} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="¿Dónde vive?"><Segment value={form.pet.environment} onChange={(v) => setSection("pet", { environment: v })} options={[{ value: "interior", label: "Interior" }, { value: "exterior", label: "Exterior" }, { value: "mixto", label: "Ambos" }]} /></Field>
            <Field label="¿Convive con otros animales?"><Segment value={form.pet.otherPets} onChange={(v) => setSection("pet", { otherPets: v })} options={[{ value: "si", label: "Sí" }, { value: "no", label: "No" }, { value: "no_se", label: "No sé" }]} /></Field>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-6">
          <h2 className="font-display text-2xl font-semibold text-brand-900">Antecedentes</h2>
          <Field label="Vacunas">
            <Segment value={form.history.vaccinated} onChange={(v) => setSection("history", { vaccinated: v })} options={[{ value: "al_dia", label: "Al día" }, { value: "incompletas", label: "Incompletas" }, { value: "ninguna", label: "Ninguna" }, { value: "no_se", label: "No sé" }]} />
          </Field>
          <Field label="Última vacuna" hint="cuál y cuándo, si lo sabes" htmlFor="lv"><input id="lv" className="input" placeholder="Ej. múltiple + rabia, marzo 2026" value={form.history.lastVaccine ?? ""} onChange={(e) => setSection("history", { lastVaccine: e.target.value })} maxLength={60} /></Field>
          <Field label="Última desparasitación interna" hint="pastilla">
            <Segment cols={3} value={form.history.dewormInternal} onChange={(v) => setSection("history", { dewormInternal: v })} options={[{ value: "ultimo_mes", label: "Último mes" }, { value: "1_3_meses", label: "1–3 meses" }, { value: "3_6_meses", label: "3–6 meses" }, { value: "mas_6_meses", label: "+6 meses" }, { value: "nunca", label: "Nunca" }, { value: "no_se", label: "No sé" }]} />
          </Field>
          <Field label="Última antipulgas / garrapatas">
            <Segment cols={3} value={form.history.dewormExternal} onChange={(v) => setSection("history", { dewormExternal: v })} options={[{ value: "ultimo_mes", label: "Último mes" }, { value: "1_3_meses", label: "1–3 meses" }, { value: "mas_3_meses", label: "+3 meses" }, { value: "nunca", label: "Nunca" }, { value: "no_se", label: "No sé" }]} />
          </Field>
          <Field label="Cirugías previas" hint="opcional" htmlFor="sg"><textarea id="sg" className="input min-h-[70px]" placeholder="Ej. esterilización, extracción de masa…" value={form.history.surgeries ?? ""} onChange={(e) => setSection("history", { surgeries: e.target.value })} maxLength={400} /></Field>
          <Field label="Enfermedades o accidentes previos" hint="opcional" htmlFor="pd"><textarea id="pd" className="input min-h-[70px]" placeholder="Ej. parvovirus de cachorro, fractura, alergia en piel…" value={form.history.previousDiseases ?? ""} onChange={(e) => setSection("history", { previousDiseases: e.target.value })} maxLength={400} /></Field>
          <Field label="Medicamentos o tratamientos actuales o recientes" hint="opcional" htmlFor="cm"><textarea id="cm" className="input min-h-[70px]" placeholder="Ej. antibiótico hace 2 semanas, suplemento articular…" value={form.history.currentMeds ?? ""} onChange={(e) => setSection("history", { currentMeds: e.target.value })} maxLength={400} /></Field>
          <Field label="Alergias conocidas" hint="opcional" htmlFor="al"><input id="al" className="input" value={form.history.allergies ?? ""} onChange={(e) => setSection("history", { allergies: e.target.value })} maxLength={200} /></Field>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <h2 className="font-display text-2xl font-semibold text-brand-900">El problema actual</h2>
          <Field label={`¿Qué le pasa a ${who}?`} hint="cuéntalo como se lo dirías al veterinario" htmlFor="mc">
            <textarea id="mc" className="input min-h-[120px]" placeholder="Ej. Desde hace 3 días vomita por las mañanas, come menos y está decaído. Ayer notamos que…" value={form.problem.mainComplaint} onChange={(e) => setSection("problem", { mainComplaint: e.target.value })} maxLength={1200} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="¿Desde cuándo?" htmlFor="on">
              <select id="on" className="input" value={form.problem.onset} onChange={(e) => setSection("problem", { onset: e.target.value as Form["problem"]["onset"] })}>
                <option value="horas">Menos de 24 horas</option><option value="1_2_dias">1 a 2 días</option><option value="3_7_dias">3 a 7 días</option><option value="1_4_semanas">1 a 4 semanas</option><option value="mas_1_mes">Más de un mes</option>
              </select>
            </Field>
            <Field label="¿Cómo va?">
              <Segment cols={2} value={form.problem.course} onChange={(v) => setSection("problem", { course: v })} options={[{ value: "mejorando", label: "Mejorando" }, { value: "igual", label: "Igual" }, { value: "empeorando", label: "Empeorando" }, { value: "intermitente", label: "Va y viene" }]} />
            </Field>
          </div>
          <Field label="¿Qué tan grave lo ves?"><Segment value={form.problem.severity} onChange={(v) => setSection("problem", { severity: v })} options={[{ value: "leve", label: "Leve" }, { value: "moderado", label: "Moderado" }, { value: "grave", label: "Grave" }]} /></Field>

          <div>
            <span className="field-label">Marca todo lo que has notado, por sistema</span>
            <div className="space-y-4">
              {SYSTEMS.map((sys) => (
                <details key={sys.id} className="rounded-xl border border-sand-200 bg-white p-4" open={sys.symptoms.some((s) => form.problem.symptoms.includes(s.id))}>
                  <summary className="cursor-pointer select-none text-sm font-semibold text-brand-900">
                    {sys.icon} {sys.label}
                    {sys.symptoms.filter((s) => form.problem.symptoms.includes(s.id)).length > 0 && (
                      <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs text-brand-800">{sys.symptoms.filter((s) => form.problem.symptoms.includes(s.id)).length}</span>
                    )}
                  </summary>
                  <div className="mt-3"><Chips selected={form.problem.symptoms} onToggle={toggleSymptom} options={sys.symptoms} /></div>
                </details>
              ))}
            </div>
          </div>

          {activeFollowUps.length > 0 && (
            <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-5">
              <p className="text-sm font-bold text-brand-900">Unas preguntas más sobre lo que marcaste</p>
              <div className="mt-4 space-y-4">
                {activeFollowUps.map((q) => (
                  <Field key={q.id} label={q.label}>
                    <div className="flex flex-wrap gap-2">
                      {q.options.map((o) => (
                        <button key={o} type="button" className="chip" data-active={form.problem.followUps?.[q.id] === o} onClick={() => setSection("problem", { followUps: { ...(form.problem.followUps ?? {}), [q.id]: o } })}>{o}</button>
                      ))}
                    </div>
                  </Field>
                ))}
              </div>
            </div>
          )}

          <Field label="¿Pasó algo que pueda explicarlo?" hint="opcional" htmlFor="tr"><input id="tr" className="input" placeholder="Ej. comió un hueso, cambio de comida, pelea, caída, visita al parque…" value={form.problem.trigger ?? ""} onChange={(e) => setSection("problem", { trigger: e.target.value })} maxLength={400} /></Field>
          <Field label="¿Qué has intentado hasta ahora?" hint="opcional" htmlFor="tt"><input id="tt" className="input" placeholder="Ej. ayuno, dieta blanda, algún medicamento…" value={form.problem.treatmentsTried ?? ""} onChange={(e) => setSection("problem", { treatmentsTried: e.target.value })} maxLength={400} /></Field>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6">
          <h2 className="font-display text-2xl font-semibold text-brand-900">Hábitos en los últimos días</h2>
          <Field label="Apetito"><Segment value={form.habits.appetite} onChange={(v) => setSection("habits", { appetite: v })} options={[{ value: "normal", label: "Normal" }, { value: "menos", label: "Menos" }, { value: "nada", label: "Nada" }, { value: "mas", label: "Más" }]} /></Field>
          <Field label="Agua"><Segment value={form.habits.water} onChange={(v) => setSection("habits", { water: v })} options={[{ value: "normal", label: "Normal" }, { value: "menos", label: "Menos" }, { value: "mas", label: "Más" }, { value: "nada", label: "No bebe" }]} /></Field>
          <Field label="Orina"><Segment cols={3} value={form.habits.urine} onChange={(v) => setSection("habits", { urine: v })} options={[{ value: "normal", label: "Normal" }, { value: "mas", label: "Más" }, { value: "menos", label: "Menos" }, { value: "nada", label: "No orina" }, { value: "no_se", label: "No sé" }]} /></Field>
          <Field label="Heces"><Segment cols={3} value={form.habits.stool} onChange={(v) => setSection("habits", { stool: v })} options={[{ value: "normal", label: "Normales" }, { value: "blanda", label: "Blandas" }, { value: "diarrea", label: "Diarrea" }, { value: "estrenido", label: "Estreñido" }, { value: "no_ha_hecho", label: "No ha hecho" }, { value: "no_se", label: "No sé" }]} /></Field>
          <Field label="Actividad"><Segment value={form.habits.activity} onChange={(v) => setSection("habits", { activity: v })} options={[{ value: "normal", label: "Normal" }, { value: "menos", label: "Menos" }, { value: "mucho_menos", label: "Casi no se mueve" }]} /></Field>
          <Field label="Comportamiento"><Segment value={form.habits.behavior} onChange={(v) => setSection("habits", { behavior: v })} options={[{ value: "normal", label: "Normal" }, { value: "algo_raro", label: "Algo raro" }, { value: "muy_distinto", label: "Muy distinto" }]} /></Field>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-6">
          <h2 className="font-display text-2xl font-semibold text-brand-900">Lo que puedes revisar en casa</h2>
          <p className="text-sm text-ink/65">Todo es opcional, pero cada dato mejora mucho la orientación. Si no sabes cómo medirlo, lee la guía de <a href="/guias/como-revisar-encias-y-signos-vitales" target="_blank" className="font-semibold text-brand-700 underline">encías y signos vitales</a>.</p>
          <Field label="Color de las encías">
            <Segment cols={3} value={form.vitals.gums} onChange={(v) => setSection("vitals", { gums: v })} options={[{ value: "rosadas", label: "Rosadas" }, { value: "palidas", label: "Pálidas" }, { value: "azuladas", label: "Azuladas" }, { value: "rojas", label: "Muy rojas" }, { value: "amarillas", label: "Amarillas" }, { value: "no_se", label: "No revisé" }]} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Al presionar la encía, vuelve a rosado en…"><Segment value={form.vitals.crt} onChange={(v) => setSection("vitals", { crt: v })} options={[{ value: "menos_2s", label: "< 2 s" }, { value: "mas_2s", label: "> 2 s" }, { value: "no_se", label: "No medí" }]} /></Field>
            <Field label="Pliegue de piel (hidratación)"><Segment value={form.vitals.hydration} onChange={(v) => setSection("vitals", { hydration: v })} options={[{ value: "normal", label: "Vuelve rápido" }, { value: "pliegue_lento", label: "Tarda" }, { value: "no_se", label: "No medí" }]} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Temperatura (°C)" hint="rectal" htmlFor="t"><input id="t" className="input" type="number" inputMode="decimal" step={0.1} min={30} max={45} placeholder="38.0–39.2" value={form.vitals.temperature} onChange={(e) => setSection("vitals", { temperature: e.target.value })} /></Field>
            <Field label="Respiraciones / min" hint="en reposo" htmlFor="rr"><input id="rr" className="input" type="number" inputMode="numeric" placeholder={sp === "perro" ? "15–30" : "20–30"} value={form.vitals.respRate} onChange={(e) => setSection("vitals", { respRate: e.target.value })} /></Field>
            <Field label="Latidos / min" htmlFor="hr"><input id="hr" className="input" type="number" inputMode="numeric" placeholder={sp === "perro" ? "60–140" : "140–220"} value={form.vitals.heartRate} onChange={(e) => setSection("vitals", { heartRate: e.target.value })} /></Field>
          </div>
          <Field label="Condición corporal" hint="1 muy flaco · 3 ideal · 5 obeso">
            <Segment cols={5} value={form.vitals.bodyCondition} onChange={(v) => setSection("vitals", { bodyCondition: v })} options={[{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4" }, { value: "5", label: "5" }]} />
          </Field>
          <div>
            <span className="field-label">¿Cómo se ve?</span>
            <AppearancePicker species={sp} value={form.vitals.appearance} onChange={(appearance) => setSection("vitals", { appearance })} />
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-6">
          <h2 className="font-display text-2xl font-semibold text-brand-900">Fotos</h2>
          <p className="text-sm text-ink/65">Hasta 4 fotos. Elige qué muestra cada una antes de subirla: cuerpo entero (postura), la zona afectada de cerca, las encías, los ojos, o heces/vómito. Con buena luz y sin flash.</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PHOTO_LABELS) as PhotoLabel[]).map((k) => (
              <button key={k} type="button" className="chip" data-active={photoLabel === k} onClick={() => setPhotoLabel(k)}>{PHOTO_LABELS[k]}</button>
            ))}
          </div>
          <input ref={fileInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => addPhoto(e.target.files?.[0])} />
          <button type="button" disabled={form.photos.length >= 4} onClick={() => fileInput.current?.click()} className="flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed border-sand-200 bg-sand-50/60 px-4 py-8 text-center transition hover:border-brand-300 hover:bg-brand-50 disabled:opacity-50">
            <span className="text-sm font-semibold text-brand-800">📷 Añadir foto: {PHOTO_LABELS[photoLabel]}</span>
            <span className="text-xs text-ink/50">{form.photos.length}/4</span>
          </button>
          {form.photos.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {form.photos.map((p, i) => (
                <div key={i} className="relative overflow-hidden rounded-xl border border-sand-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.dataUrl} alt={PHOTO_LABELS[p.label]} className="aspect-square w-full object-cover" />
                  <div className="flex items-center justify-between bg-white px-2 py-1 text-[11px]">
                    <span className="font-semibold text-ink/70">{PHOTO_LABELS[p.label]}</span>
                    <button type="button" className="font-semibold text-red-600" onClick={() => setForm((f) => ({ ...f, photos: f.photos.filter((_, j) => j !== i) }))}>Quitar</button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="rounded-xl border border-sand-200 bg-sand-100/60 p-4 text-xs text-ink/60">
            Al enviar, la información y las fotos se procesan con un modelo de IA para generar tu informe. No se almacenan en nuestros servidores. El informe es una orientación avanzada, no un diagnóstico.
          </div>
        </div>
      )}

      {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="mt-8 flex items-center justify-between gap-3">
        <button type="button" className="btn-ghost" disabled={step === 0 || status === "loading"} onClick={() => { setError(null); setStep((s) => s - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}>← Atrás</button>
        {step < STEPS.length - 1 ? (
          <button type="button" className="btn-primary" onClick={next}>Continuar →</button>
        ) : (
          <button type="button" className="btn-primary" disabled={status === "loading"} onClick={submit}>
            {status === "loading" ? "Generando informe (30–60 s)…" : "Generar informe completo"}
          </button>
        )}
      </div>
    </div>
  );
}
