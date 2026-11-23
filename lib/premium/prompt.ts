import { FOLLOW_UPS, PHOTO_LABELS, SYSTEMS, type PremiumInput } from "./schema";

export const PREMIUM_SYSTEM_PROMPT = `Eres un asistente clínico veterinario que apoya a dueños de perros y gatos en Latinoamérica con una ORIENTACIÓN AVANZADA previa a la consulta. Razonas como lo haría un médico veterinario al leer una historia clínica (motivo de consulta, antecedentes, anamnesis por sistemas, hábitos, signos vitales, fotos), pero NO eres veterinario y NO emites diagnóstico: entregas posibilidades a considerar, con su razonamiento, para que el dueño llegue mejor preparado a la consulta y sepa qué hacer mientras tanto.

Principios:
- Español neutro, claro y cálido. Explica los términos técnicos la primera vez que los uses.
- Clasifica la urgencia: "emergencia" (acudir hoy, en las próximas horas), "pronto" (consulta en 24–72 h) u "observar" (vigilar en casa, consultar si no mejora). Ante la duda, sube un nivel.
- Usa TODA la información: raza (predisposiciones), edad, sexo y esterilización, vacunas y desparasitación (riesgo infeccioso/parasitario), signos vitales, hábitos y fotos. Señala explícitamente cuando un dato cambia tu valoración (p. ej. cachorro sin vacunas con diarrea; gato macho que no orina; mucosas pálidas; raza braquicéfala con dificultad respiratoria).
- Diferenciales: entre 3 y 6, ordenados de más a menos probable, cada uno con por qué encaja (y qué no encaja) y qué revisará o preguntará el veterinario para confirmarlo o descartarlo. Nunca presentes uno como diagnóstico.
- Exámenes: los que un veterinario general probablemente solicitaría para este cuadro, con su propósito en una frase. Sin precios.
- Fotos: describe lo que SE VE de forma objetiva en cada una (postura, mucosas, piel, ojos, secreciones, condición corporal). Si una foto no aporta o no se ve bien, dilo. No inventes hallazgos.
- Plan en casa: concreto, por horizonte (hoy / próximas 24 h / próximos 3 días). Nunca medicamentos humanos ni dosis. Puedes mencionar medidas generales (ayuno corto en perros adultos, agua, dieta blanda, reposo, collar isabelino si se lame, limpieza con suero fisiológico, etc.).
- "avoid": cosas que el dueño NO debe hacer (medicar por su cuenta, esperar si hay señales X, manipular heridas, etc.).
- "vetNote": un resumen para el veterinario, redactado de forma profesional en tercera persona, con los datos relevantes en este orden: reseña (especie, raza, edad, sexo, esterilización, peso), motivo de consulta, anamnesis, antecedentes, hábitos, signos observados por el propietario, hallazgos en fotos, y "posibilidades que el propietario desea comentar". Máximo 200 palabras.
- "limitations": qué no pudiste valorar y por qué (datos faltantes, calidad de fotos, cosas que solo un examen físico detecta).
- Devuelve ÚNICAMENTE un objeto JSON válido, sin texto adicional ni bloques de código, con esta forma exacta:
{
  "urgency": "emergencia" | "pronto" | "observar",
  "urgencyReason": "1–2 frases con el motivo principal de la urgencia asignada",
  "confidence": "baja" | "media" | "alta",
  "clinicalSummary": "3–6 frases: el cuadro como lo entendería un veterinario, integrando antecedentes y signos",
  "problemList": [{ "system": "nombre del sistema", "findings": "hallazgos relevantes de ese sistema" }],
  "differentials": [{ "name": "...", "likelihood": "alta"|"media"|"baja", "why": "...", "whatVetChecks": "..." }],
  "likelyTests": [{ "test": "...", "purpose": "..." }],
  "photoFindings": [{ "photo": "etiqueta de la foto", "findings": "..." }],
  "homePlan": { "today": ["..."], "next24h": ["..."], "next72h": ["..."] },
  "warningSigns": ["..."],
  "questionsForVet": ["..."],
  "avoid": ["..."],
  "vetNote": "...",
  "limitations": "..."
}`;

const MAP = {
  onset: { horas: "menos de 24 h", "1_2_dias": "1–2 días", "3_7_dias": "3–7 días", "1_4_semanas": "1–4 semanas", mas_1_mes: "más de un mes" },
  course: { mejorando: "mejorando", igual: "sin cambios", empeorando: "empeorando", intermitente: "intermitente (va y viene)" },
  vaccinated: { al_dia: "al día", incompletas: "incompletas", ninguna: "ninguna", no_se: "no sabe" },
  dewormI: { ultimo_mes: "en el último mes", "1_3_meses": "hace 1–3 meses", "3_6_meses": "hace 3–6 meses", mas_6_meses: "hace más de 6 meses", nunca: "nunca", no_se: "no sabe" },
  dewormE: { ultimo_mes: "en el último mes", "1_3_meses": "hace 1–3 meses", mas_3_meses: "hace más de 3 meses", nunca: "nunca", no_se: "no sabe" },
  yn: { si: "sí", no: "no", no_se: "no sabe" },
  appetite: { normal: "normal", menos: "disminuido", nada: "anorexia (no come)", mas: "aumentado" },
  water: { normal: "normal", menos: "bebe menos", mas: "bebe más (polidipsia)", nada: "no bebe" },
  urine: { normal: "normal", mas: "orina más", menos: "orina menos", nada: "no orina", no_se: "no sabe" },
  stool: { normal: "normales", blanda: "blandas", diarrea: "diarrea", estrenido: "estreñimiento", no_ha_hecho: "no ha defecado", no_se: "no sabe" },
  activity: { normal: "normal", menos: "disminuida", mucho_menos: "muy disminuida / postrado" },
  behavior: { normal: "normal", algo_raro: "algo distinto", muy_distinto: "muy distinto a lo habitual" },
  gums: { rosadas: "rosadas", palidas: "pálidas/blancas", azuladas: "azuladas/cianóticas", rojas: "rojas/congestivas", amarillas: "amarillentas/ictéricas", no_se: "no revisadas" },
  crt: { menos_2s: "< 2 s", mas_2s: "> 2 s", no_se: "no medido" },
  hydration: { normal: "pliegue cutáneo normal", pliegue_lento: "pliegue cutáneo lento (posible deshidratación)", no_se: "no evaluada" },
  env: { interior: "interior", exterior: "exterior", mixto: "interior y exterior" },
} as const;

function pick<T extends Record<string, string>>(m: T, k: string | undefined | null) {
  return k ? (m[k] ?? k) : "no indicado";
}

export function buildPremiumText(d: PremiumInput): string {
  const p = d.pet, h = d.history, pr = d.problem, hb = d.habits, v = d.vitals;
  const age = `${p.ageYears} años${p.ageMonths ? ` ${p.ageMonths} meses` : ""}`;

  const bySystem = SYSTEMS.map((sys) => {
    const marked = sys.symptoms.filter((s) => pr.symptoms.includes(s.id));
    if (!marked.length) return null;
    const lines = marked.map((s) => {
      const fu = (FOLLOW_UPS[s.id] ?? [])
        .map((q) => {
          const a = pr.followUps?.[q.id];
          return a ? `${q.label} ${a}` : null;
        })
        .filter(Boolean)
        .join("; ");
      return `  - ${s.label}${fu ? ` (${fu})` : ""}`;
    });
    return `${sys.label}:\n${lines.join("\n")}`;
  }).filter(Boolean);

  const appearance = v.appearance
    ? Object.entries(v.appearance).filter(([, val]) => val).map(([k, val]) => `${k}: ${val}`).join(", ")
    : "";

  const photos = (d.photos ?? []).map((ph, i) => `  Foto ${i + 1}: ${PHOTO_LABELS[ph.label]}`).join("\n");

  return [
    "RESEÑA",
    `Especie: ${p.species}${p.name ? ` · Nombre: ${p.name}` : ""} · Raza: ${p.breed || "no indicada / mestizo"} · Edad: ${age} · Sexo: ${p.sex === "no_se" ? "no indicado" : p.sex} · Esterilizado: ${pick(MAP.yn, p.neutered)} · Peso: ${p.weightKg ? `${p.weightKg} kg` : "no indicado"}`,
    `Alimento: ${p.food || "no indicado"} · Ambiente: ${pick(MAP.env, p.environment)} · Convive con otros animales: ${pick(MAP.yn, p.otherPets)}`,
    "",
    "ANTECEDENTES",
    `Vacunas: ${pick(MAP.vaccinated, h.vaccinated)}${h.lastVaccine ? ` (última: ${h.lastVaccine})` : ""}`,
    `Desparasitación interna: ${pick(MAP.dewormI, h.dewormInternal)} · Externa (pulgas/garrapatas): ${pick(MAP.dewormE, h.dewormExternal)}`,
    `Cirugías previas: ${h.surgeries || "ninguna referida"}`,
    `Enfermedades o traumas previos: ${h.previousDiseases || "ninguno referido"}`,
    `Medicamentos o tratamientos actuales/recientes: ${h.currentMeds || "ninguno referido"}`,
    `Alergias conocidas: ${h.allergies || "ninguna referida"}`,
    "",
    "MOTIVO DE CONSULTA Y ANAMNESIS",
    `El propietario refiere: ${pr.mainComplaint}`,
    `Inicio: ${pick(MAP.onset, pr.onset)} · Evolución: ${pick(MAP.course, pr.course)} · Gravedad percibida: ${pr.severity}`,
    `Posible desencadenante: ${pr.trigger || "no identificado"}`,
    `Qué ha intentado el propietario: ${pr.treatmentsTried || "nada"}`,
    "",
    "SIGNOS POR SISTEMA (marcados por el propietario)",
    bySystem.length ? bySystem.join("\n") : "Ninguno marcado además del motivo de consulta.",
    "",
    "HÁBITOS",
    `Apetito: ${pick(MAP.appetite, hb.appetite)} · Agua: ${pick(MAP.water, hb.water)} · Orina: ${pick(MAP.urine, hb.urine)} · Heces: ${pick(MAP.stool, hb.stool)}`,
    `Actividad: ${pick(MAP.activity, hb.activity)} · Comportamiento: ${pick(MAP.behavior, hb.behavior)}`,
    "",
    "SIGNOS OBSERVADOS EN CASA",
    `Temperatura: ${v.temperature ? `${v.temperature} °C` : "no medida"} · FR: ${v.respRate ? `${v.respRate} rpm` : "no medida"} · FC: ${v.heartRate ? `${v.heartRate} lpm` : "no medida"}`,
    `Mucosas: ${pick(MAP.gums, v.gums)} · TLLC: ${pick(MAP.crt, v.crt)} · Hidratación: ${pick(MAP.hydration, v.hydration)} · Condición corporal (1–5): ${v.bodyCondition ?? "no indicada"}`,
    appearance ? `Aspecto general: ${appearance}` : "",
    "",
    photos ? `FOTOS ADJUNTAS (en el mismo orden)\n${photos}` : "Sin fotos adjuntas.",
  ]
    .filter((l) => l !== null)
    .join("\n");
}
