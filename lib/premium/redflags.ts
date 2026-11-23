import type { PremiumInput, PremiumResult } from "./schema";

/** Reglas de seguridad independientes del modelo. */
export function detectPremiumRedFlags(d: PremiumInput): string[] {
  const s = new Set(d.problem.symptoms);
  const f = d.problem.followUps ?? {};
  const flags: string[] = [];
  const isCat = d.pet.species === "gato";
  const young = d.pet.ageYears === 0 && (d.pet.ageMonths ?? 0) < 6;

  if (s.has("dificultad_respirar")) flags.push("Dificultad respiratoria");
  if (d.vitals.gums === "azuladas") flags.push("Mucosas azuladas (cianosis)");
  if (d.vitals.gums === "palidas") flags.push("Mucosas pálidas (posible anemia, hemorragia o shock)");
  if (d.vitals.crt === "mas_2s") flags.push("Tiempo de llenado capilar prolongado (> 2 s)");
  if (d.vitals.temperature && (d.vitals.temperature >= 40.5 || d.vitals.temperature < 37.5)) flags.push(`Temperatura fuera de rango crítico (${d.vitals.temperature} °C)`);
  if (s.has("convulsiones")) flags.push("Convulsiones");
  if (s.has("no_orina") || d.habits.urine === "nada") flags.push(isCat && d.pet.sex !== "hembra" ? "Gato macho que no orina (posible obstrucción uretral)" : "No orina");
  if (s.has("abdomen_hinchado") && (s.has("vomito") || d.pet.species === "perro")) flags.push("Abdomen distendido (riesgo de torsión u obstrucción)");
  if (f.vomito_contenido === "Sangre" || f.diarrea_aspecto === "Negra / alquitrán" || s.has("sangre_heces")) flags.push("Sangrado digestivo");
  if (f.vomito_frecuencia === "4 o más" && d.habits.water !== "normal") flags.push("Vómitos repetidos con alteración en la ingesta de agua");
  if (s.has("tambalea") && s.has("decaido")) flags.push("Ataxia con decaimiento");
  if (d.habits.activity === "mucho_menos" && d.habits.appetite === "nada") flags.push("Postración con anorexia");
  if (young && d.history.vaccinated !== "al_dia" && (s.has("vomito") || s.has("diarrea"))) flags.push("Cachorro/gatito sin vacunas completas con signos digestivos (riesgo de parvovirus/panleucopenia)");
  if (isCat && d.habits.appetite === "nada" && ["3_7_dias", "1_4_semanas", "mas_1_mes"].includes(d.problem.onset)) flags.push("Gato con anorexia de más de 48–72 h (riesgo de lipidosis hepática)");
  if (f.conv_duracion === "Más de 3 min") flags.push("Convulsión prolongada");
  if (s.has("ojo_cerrado") && s.has("ojo_nublado")) flags.push("Ojo cerrado y con cambio de color (posible úlcera, glaucoma o uveítis)");
  return flags;
}

export function applyPremiumRedFlags(r: PremiumResult, flags: string[]): PremiumResult {
  if (!flags.length) return r;
  return {
    ...r,
    urgency: "emergencia",
    urgencyReason: `Se detectaron señales que requieren valoración veterinaria inmediata: ${flags.join("; ")}. ${r.urgencyReason}`,
    warningSigns: Array.from(new Set([...flags, ...r.warningSigns])),
  };
}
