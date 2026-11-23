import { z } from "zod";

/**
 * Anamnesis premium. Sigue la estructura de una historia clínica veterinaria
 * (motivo de consulta, antecedentes, anamnesis por sistemas, hábitos, signos
 * vitales observables en casa, fotos) con solo lo que un dueño puede responder.
 */

export const SYSTEMS = [
  {
    id: "digestivo",
    label: "Digestivo",
    icon: "🍽️",
    symptoms: [
      { id: "vomito", label: "Vómito" },
      { id: "diarrea", label: "Diarrea" },
      { id: "estrenimiento", label: "Estreñimiento" },
      { id: "no_come", label: "No come o come menos" },
      { id: "come_mas", label: "Come más de lo normal" },
      { id: "babeo", label: "Babeo excesivo" },
      { id: "mal_aliento", label: "Mal aliento" },
      { id: "abdomen_hinchado", label: "Abdomen hinchado o duro" },
      { id: "sangre_heces", label: "Sangre en heces o vómito" },
    ],
  },
  {
    id: "respiratorio",
    label: "Respiratorio",
    icon: "🫁",
    symptoms: [
      { id: "tos", label: "Tos" },
      { id: "estornudos", label: "Estornudos" },
      { id: "secrecion_nasal", label: "Secreción nasal" },
      { id: "dificultad_respirar", label: "Dificultad para respirar" },
      { id: "respira_rapido", label: "Respira rápido en reposo" },
      { id: "ruidos", label: "Ruidos al respirar / ronquidos nuevos" },
    ],
  },
  {
    id: "piel",
    label: "Piel y pelaje",
    icon: "🐾",
    symptoms: [
      { id: "picazon", label: "Picazón / se rasca o lame mucho" },
      { id: "caida_pelo", label: "Caída de pelo o zonas sin pelo" },
      { id: "heridas", label: "Heridas, costras o enrojecimiento" },
      { id: "bultos", label: "Bultos o masas" },
      { id: "pulgas", label: "Pulgas o garrapatas" },
      { id: "olor", label: "Mal olor en piel u oídos" },
    ],
  },
  {
    id: "ojos_oidos",
    label: "Ojos y oídos",
    icon: "👁️",
    symptoms: [
      { id: "ojos_rojos", label: "Ojos rojos" },
      { id: "secrecion_ocular", label: "Lagañas o secreción ocular" },
      { id: "ojo_cerrado", label: "Ojo cerrado o entrecerrado" },
      { id: "ojo_nublado", label: "Ojo nublado o con cambio de color" },
      { id: "choca", label: "Choca con cosas / parece no ver" },
      { id: "sacude_cabeza", label: "Sacude la cabeza o se rasca los oídos" },
      { id: "secrecion_oido", label: "Secreción o mal olor en oídos" },
    ],
  },
  {
    id: "urinario",
    label: "Urinario",
    icon: "💧",
    symptoms: [
      { id: "orina_mas", label: "Orina más veces o más cantidad" },
      { id: "orina_poco", label: "Orina poco o con esfuerzo" },
      { id: "no_orina", label: "No orina / va al arenero sin producir" },
      { id: "sangre_orina", label: "Sangre en la orina" },
      { id: "orina_fuera", label: "Orina fuera del lugar habitual" },
      { id: "bebe_mas", label: "Bebe mucha más agua" },
    ],
  },
  {
    id: "locomotor",
    label: "Huesos y músculos",
    icon: "🦴",
    symptoms: [
      { id: "cojera", label: "Cojera" },
      { id: "dolor_moverse", label: "Dolor al moverse o al tocarlo" },
      { id: "rigidez", label: "Rigidez / le cuesta levantarse" },
      { id: "no_salta", label: "Ya no salta o sube escaleras" },
      { id: "hinchazon", label: "Hinchazón en una pata o articulación" },
    ],
  },
  {
    id: "nervioso",
    label: "Nervioso y comportamiento",
    icon: "🧠",
    symptoms: [
      { id: "convulsiones", label: "Convulsiones" },
      { id: "temblores", label: "Temblores" },
      { id: "desorientado", label: "Desorientado / camina en círculos" },
      { id: "tambalea", label: "Se tambalea o pierde el equilibrio" },
      { id: "cabeza_ladeada", label: "Cabeza ladeada" },
      { id: "decaido", label: "Decaído / duerme mucho más" },
      { id: "agresivo", label: "Irritable o agresivo (nuevo)" },
      { id: "se_esconde", label: "Se esconde / evita contacto" },
    ],
  },
  {
    id: "reproductivo",
    label: "Reproductivo",
    icon: "🩺",
    symptoms: [
      { id: "secrecion_vulvar", label: "Secreción vulvar o del pene" },
      { id: "celo_irregular", label: "Celo irregular o prolongado" },
      { id: "mamas", label: "Mamas inflamadas o con bultos" },
      { id: "testiculos", label: "Cambios en testículos" },
      { id: "gestante", label: "Está gestante o tuvo crías recientemente" },
    ],
  },
] as const;

export type SystemId = (typeof SYSTEMS)[number]["id"];

/** Preguntas de profundización según síntoma marcado */
export const FOLLOW_UPS: Record<string, { id: string; label: string; options: string[] }[]> = {
  vomito: [
    { id: "vomito_frecuencia", label: "¿Cuántas veces en las últimas 24 h?", options: ["1", "2–3", "4 o más"] },
    { id: "vomito_contenido", label: "¿Qué contiene?", options: ["Comida", "Líquido amarillo / bilis", "Espuma blanca", "Sangre", "Cuerpo extraño"] },
    { id: "vomito_relacion", label: "¿Relación con la comida?", options: ["Justo después de comer", "Horas después", "Con el estómago vacío", "Sin relación"] },
  ],
  diarrea: [
    { id: "diarrea_aspecto", label: "¿Cómo es?", options: ["Blanda formada", "Líquida", "Con moco", "Con sangre roja", "Negra / alquitrán"] },
    { id: "diarrea_frecuencia", label: "¿Cuántas veces al día?", options: ["1–2", "3–5", "Más de 5"] },
  ],
  tos: [
    { id: "tos_tipo", label: "¿Cómo es la tos?", options: ["Seca, como bocina", "Húmeda / con flema", "Arcadas al final", "Solo al excitarse o tirar de la correa"] },
    { id: "tos_cuando", label: "¿Cuándo?", options: ["De noche / al acostarse", "Con ejercicio", "Todo el día"] },
  ],
  cojera: [
    { id: "cojera_pata", label: "¿Qué pata?", options: ["Delantera derecha", "Delantera izquierda", "Trasera derecha", "Trasera izquierda", "Varias"] },
    { id: "cojera_inicio", label: "¿Cómo empezó?", options: ["De repente (golpe, salto, juego)", "Poco a poco", "Va y viene"] },
    { id: "cojera_apoyo", label: "¿Apoya la pata?", options: ["Sí, cojea leve", "Apoya poco", "No la apoya"] },
  ],
  picazon: [
    { id: "picazon_zona", label: "¿Dónde se rasca más?", options: ["Patas", "Orejas / cabeza", "Lomo y base de la cola", "Abdomen / axilas", "Todo el cuerpo"] },
    { id: "picazon_estacional", label: "¿Ocurre en ciertas épocas?", options: ["Sí", "No", "Es la primera vez"] },
  ],
  secrecion_ocular: [
    { id: "ojo_cual", label: "¿Qué ojo?", options: ["Derecho", "Izquierdo", "Ambos"] },
    { id: "ojo_secrecion_tipo", label: "¿Cómo es la secreción?", options: ["Transparente / acuosa", "Amarilla o verde", "Marrón / lagaña seca", "Con sangre"] },
  ],
  ojo_nublado: [{ id: "ojo_nublado_cual", label: "¿Qué ojo?", options: ["Derecho", "Izquierdo", "Ambos"] }],
  ojo_cerrado: [{ id: "ojo_cerrado_cual", label: "¿Qué ojo?", options: ["Derecho", "Izquierdo", "Ambos"] }],
  no_orina: [{ id: "no_orina_horas", label: "¿Hace cuántas horas no orina?", options: ["Menos de 12", "12–24", "Más de 24"] }],
  convulsiones: [
    { id: "conv_duracion", label: "¿Cuánto duró?", options: ["Menos de 1 min", "1–3 min", "Más de 3 min"] },
    { id: "conv_veces", label: "¿Cuántas veces?", options: ["Primera vez", "2–3 en el último mes", "Más frecuente"] },
  ],
  bultos: [
    { id: "bulto_tiempo", label: "¿Desde cuándo lo notas?", options: ["Días", "Semanas", "Meses"] },
    { id: "bulto_cambio", label: "¿Ha cambiado?", options: ["Crece rápido", "Crece lento", "Igual", "Se abrió o sangra"] },
  ],
  heridas: [{ id: "heridas_zona", label: "¿Dónde?", options: ["Cara", "Orejas", "Patas", "Lomo / cola", "Abdomen", "Varias zonas"] }],
};

const yesNoUnknown = z.enum(["si", "no", "no_se"]);

export const premiumSchema = z.object({
  pet: z.object({
    species: z.enum(["perro", "gato"]),
    name: z.string().trim().max(40).optional().or(z.literal("")),
    breed: z.string().trim().max(60).optional().or(z.literal("")),
    ageYears: z.coerce.number().min(0).max(30),
    ageMonths: z.coerce.number().min(0).max(11).optional(),
    sex: z.enum(["macho", "hembra", "no_se"]),
    neutered: yesNoUnknown,
    weightKg: z.coerce.number().min(0).max(120).optional().nullable(),
    food: z.string().trim().max(120).optional().or(z.literal("")),
    environment: z.enum(["interior", "exterior", "mixto"]),
    otherPets: yesNoUnknown,
  }),
  history: z.object({
    vaccinated: z.enum(["al_dia", "incompletas", "ninguna", "no_se"]),
    lastVaccine: z.string().trim().max(60).optional().or(z.literal("")),
    dewormInternal: z.enum(["ultimo_mes", "1_3_meses", "3_6_meses", "mas_6_meses", "nunca", "no_se"]),
    dewormExternal: z.enum(["ultimo_mes", "1_3_meses", "mas_3_meses", "nunca", "no_se"]),
    surgeries: z.string().trim().max(400).optional().or(z.literal("")),
    previousDiseases: z.string().trim().max(400).optional().or(z.literal("")),
    currentMeds: z.string().trim().max(400).optional().or(z.literal("")),
    allergies: z.string().trim().max(200).optional().or(z.literal("")),
  }),
  problem: z.object({
    mainComplaint: z.string().trim().min(5).max(1200),
    onset: z.enum(["horas", "1_2_dias", "3_7_dias", "1_4_semanas", "mas_1_mes"]),
    course: z.enum(["mejorando", "igual", "empeorando", "intermitente"]),
    severity: z.enum(["leve", "moderado", "grave"]),
    symptoms: z.array(z.string()).max(60),
    followUps: z.record(z.string(), z.string()).optional(),
    trigger: z.string().trim().max(400).optional().or(z.literal("")),
    treatmentsTried: z.string().trim().max(400).optional().or(z.literal("")),
  }),
  habits: z.object({
    appetite: z.enum(["normal", "menos", "nada", "mas"]),
    water: z.enum(["normal", "menos", "mas", "nada"]),
    urine: z.enum(["normal", "mas", "menos", "nada", "no_se"]),
    stool: z.enum(["normal", "blanda", "diarrea", "estrenido", "no_ha_hecho", "no_se"]),
    activity: z.enum(["normal", "menos", "mucho_menos"]),
    behavior: z.enum(["normal", "algo_raro", "muy_distinto"]),
  }),
  vitals: z.object({
    temperature: z.coerce.number().min(30).max(45).optional().nullable(),
    respRate: z.coerce.number().min(4).max(200).optional().nullable(),
    heartRate: z.coerce.number().min(20).max(400).optional().nullable(),
    gums: z.enum(["rosadas", "palidas", "azuladas", "rojas", "amarillas", "no_se"]),
    crt: z.enum(["menos_2s", "mas_2s", "no_se"]),
    hydration: z.enum(["normal", "pliegue_lento", "no_se"]),
    bodyCondition: z.coerce.number().min(1).max(5).optional().nullable(),
    appearance: z
      .object({
        orejas: z.enum(["arriba", "normal", "gachas"]).optional(),
        postura: z.enum(["normal", "encorvado", "echado"]).optional(),
        cola: z.enum(["arriba", "normal", "entre_patas"]).optional(),
        ojos: z.enum(["brillantes", "apagados", "secrecion"]).optional(),
      })
      .optional(),
  }),
  photos: z
    .array(
      z.object({
        label: z.enum(["cuerpo", "zona_afectada", "encias", "ojos", "heces_vomito", "otra"]),
        dataUrl: z.string().max(700_000),
      }),
    )
    .max(4)
    .optional(),
});

export type PremiumInput = z.infer<typeof premiumSchema>;

export type PhotoLabel = "cuerpo" | "zona_afectada" | "encias" | "ojos" | "heces_vomito" | "otra";
export const PHOTO_LABELS: Record<PhotoLabel, string> = {
  cuerpo: "Cuerpo entero / postura",
  zona_afectada: "Zona afectada",
  encias: "Encías",
  ojos: "Ojos",
  heces_vomito: "Heces o vómito",
  otra: "Otra",
};

/** ---------- Salida del informe ---------- */

export const premiumResultSchema = z.object({
  urgency: z.enum(["emergencia", "pronto", "observar"]),
  urgencyReason: z.string(),
  confidence: z.enum(["baja", "media", "alta"]),
  clinicalSummary: z.string(),
  problemList: z.array(z.object({ system: z.string(), findings: z.string() })),
  differentials: z.array(
    z.object({
      name: z.string(),
      likelihood: z.enum(["alta", "media", "baja"]),
      why: z.string(),
      whatVetChecks: z.string(),
    }),
  ),
  likelyTests: z.array(z.object({ test: z.string(), purpose: z.string() })),
  photoFindings: z.array(z.object({ photo: z.string(), findings: z.string() })),
  homePlan: z.object({ today: z.array(z.string()), next24h: z.array(z.string()), next72h: z.array(z.string()) }),
  warningSigns: z.array(z.string()),
  questionsForVet: z.array(z.string()),
  avoid: z.array(z.string()),
  vetNote: z.string(),
  limitations: z.string(),
});

export type PremiumResult = z.infer<typeof premiumResultSchema>;
